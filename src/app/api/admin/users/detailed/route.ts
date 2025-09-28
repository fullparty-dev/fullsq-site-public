import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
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
      logger.security('Unauthorized admin detailed users access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // セキュリティログ
    logger.security('Admin detailed users list accessed', {
      userId: user.id,
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
    });

    // ユーザー一覧を取得（詳細情報を含む）
    const users = await prisma.user.findMany({
      include: {
        account: {
          select: {
            accountStatus: true,
            role: true,
            loginCount: true,
            lastLoginAt: true,
            firstLoginAt: true,
            planType: true,
            premiumStartAt: true,
            premiumEndAt: true,
            coinBalance: true,
            accountRestrictionLevel: true,
            specialFlags: true,
            promoCodeHistory: true,
            updatedAt: true
          }
        },
        gameProfile: {
          select: {
            hostedPartyCount: true,
            joinedPartyCount: true,
            reputationScore: true,
            isDiscordLinked: true,
            gameIds: {
              select: {
                id: true,
                gameId: true,
                value: true,
                createdAt: true,
                updatedAt: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // レスポンス用のデータを整形
    const formattedUsers = users.map(user => {
      return {
        id: user.id,
        displayID: user.displayID,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        bannerUrl: user.bannerUrl,
        bio: user.bio,
        clipUrl: user.clipUrl,
        devices: user.devices,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        createdBy: user.createdBy,
        termsAcceptedAt: user.termsAcceptedAt.toISOString(),
        isFirstLoginComplete: user.isFirstLoginComplete,
        inviteCode: user.inviteCode,
        usedInviteCode: user.usedInviteCode,
        deletedAt: user.deletedAt?.toISOString() || null,
        // UserAccount fields
        accountStatus: user.account?.accountStatus || 'unknown',
        role: user.account?.role || 'user',
        loginCount: user.account?.loginCount || 0,
        lastLoginAt: user.account?.lastLoginAt?.toISOString(),
        firstLoginAt: user.account?.firstLoginAt?.toISOString(),
        planType: user.account?.planType || 'free',
        premiumStartAt: user.account?.premiumStartAt?.toISOString(),
        premiumEndAt: user.account?.premiumEndAt?.toISOString(),
        coinBalance: user.account?.coinBalance || 0,
        accountRestrictionLevel: user.account?.accountRestrictionLevel || 'none',
        specialFlags: user.account?.specialFlags || [],
        promoCodeHistory: user.account?.promoCodeHistory || [],
        // UserGameProfile fields
        hostedPartyCount: user.gameProfile?.hostedPartyCount || 0,
        joinedPartyCount: user.gameProfile?.joinedPartyCount || 0,
        reputationScore: user.gameProfile?.reputationScore || 0,
        isDiscordLinked: user.gameProfile?.isDiscordLinked || false,
        // UserGameId fields
        gameIds: user.gameProfile?.gameIds?.map(gameId => ({
          id: gameId.id,
          gameId: gameId.gameId,
          value: gameId.value,
          createdAt: gameId.createdAt.toISOString(),
          updatedAt: gameId.updatedAt.toISOString()
        })) || []
      };
    });

    // データアクセスログ
    logger.database('SELECT', 'users (detailed)', { userId: user.id, recordCount: users.length });

    return NextResponse.json({
      users: formattedUsers,
      total: formattedUsers.length
    });

  } catch (error) {
    console.error('❌ Admin detailed users list error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
