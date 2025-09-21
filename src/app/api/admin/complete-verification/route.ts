import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import SecurityRequestLogger from '@/lib/security/requestLogger';

export async function POST(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized admin complete-verification access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // リクエストボディから対象ユーザーIDを取得
    const { targetUserId } = await request.json();

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'Target user ID is required' },
        { status: 400 }
      );
    }

    // セキュリティログ
    const requestInfo = {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    };
    
    SecurityRequestLogger.logAuthEvent('admin_complete_verification', user.id, requestInfo, true);

    // 対象ユーザーがSupabase Authに存在するかチェック
    const { data: targetAuthUser, error: authUserError } = await supabase.auth.admin.getUserById(targetUserId);
    
    if (authUserError || !targetAuthUser.user) {
      return NextResponse.json(
        { error: 'Target user not found in Supabase Auth' },
        { status: 404 }
      );
    }

    // メール認証が未完了の場合は認証を完了
    if (!targetAuthUser.user.email_confirmed_at) {
      const { error: updateError } = await supabase.auth.admin.updateUserById(targetUserId, {
        email_confirm: true
      });

      if (updateError) {
        logger.error('Failed to confirm email in Supabase Auth', updateError, { 
          userId: targetUserId
        });
        return NextResponse.json(
          { error: 'Failed to confirm email in Supabase Auth' },
          { status: 500 }
        );
      }
    }

    // 既にDBにユーザーが存在するかチェック
    const existingDbUser = await prisma.user.findUnique({
      where: { id: targetUserId }
    });

    if (existingDbUser) {
      return NextResponse.json(
        { error: 'User already exists in database' },
        { status: 400 }
      );
    }

    // データベースにユーザーを作成
    const displayID = targetAuthUser.user.user_metadata?.displayID || `user${targetUserId.substring(0, 8)}`;
    const name = targetAuthUser.user.user_metadata?.name || targetAuthUser.user.email?.split('@')[0] || 'User';
    
    // 招待コードを生成
    const inviteCode = `INV${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // Prismaトランザクションで全テーブルを一括作成
    const newUser = await prisma.$transaction(async (tx) => {
      // メインユーザー作成
      const createdUser = await tx.user.create({
        data: {
          id: targetUserId,
          displayID: displayID,
          email: targetAuthUser.user.email!,
          name: name,
          createdBy: 'email',
          termsAcceptedAt: new Date(),
          inviteCode: inviteCode,
          devices: [],
        }
      });

      // ユーザーアカウント情報を作成
      await tx.userAccount.create({
        data: {
          userId: createdUser.id,
          accountStatus: 'active',
          planType: 'free',
          coinBalance: 0,
          role: 'user',
          accountRestrictionLevel: 'none',
          specialFlags: [],
          promoCodeHistory: [],
        }
      });

      // ユーザー設定を作成
      await tx.userSettings.create({
        data: {
          userId: createdUser.id,
          notificationPrefs: {},
          dmPreference: 'anyone',
          friendRequestPreference: 'anyone',
        }
      });

      // ゲームプロフィールを作成
      await tx.userGameProfile.create({
        data: {
          userId: createdUser.id,
          ownedGames: [],
          ownedVcTools: [],
          isDiscordLinked: false,
          lastMatchedUserIds: [],
          hostedPartyCount: 0,
          joinedPartyCount: 0,
          reputationScore: 0,
          joinedPartyIds: [],
        }
      });

      // ユーザープロフィールを作成
      await tx.userProfile.create({
        data: {
          userId: createdUser.id,
          learnedJoinProfile: {},
          activeHoursHistogram: {},
          learnedFilterBias: [],
          playStyleTags: [],
          postStyleTags: [],
          joinStyleTags: [],
        }
      });

      return createdUser;
    });

    // セキュリティログ - 管理者による認証完了
    const completionRequestInfo = {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    };
    
    SecurityRequestLogger.logAuthEvent('admin_verification_completed', user.id, completionRequestInfo, true);

    // データアクセスログ
    SecurityRequestLogger.logDataAccess('INSERT', 'users', targetUserId, 1);

    logger.userAction('admin_verification_completed', user.id, 'admin', {
      targetUserId: targetUserId,
      targetUserEmail: targetAuthUser.user.email,
      newDisplayId: displayID,
      newName: name
    });

    return NextResponse.json({
      success: true,
      message: '認証&ユーザー作成が完了しました',
      user: {
        id: newUser.id,
        displayID: newUser.displayID,
        name: newUser.name,
        email: targetAuthUser.user.email
      }
    });
    
  } catch (error) {
    logger.error('Admin complete verification error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
