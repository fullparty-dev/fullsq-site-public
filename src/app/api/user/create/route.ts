import { NextRequest, NextResponse } from 'next/server'

import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError } from '@/lib/api-error-handler'
import { createRequestInfo, parseAndValidate } from '@/lib/api-helpers'
import { cleanDisplayId, generateInviteCode } from '@/lib/display-id-utils'
import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { createServerSupabaseClient } from '@/lib/supabase'
import { userCreateSchema } from '@/lib/validation/auth'


async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    // user/create では email も必要なので、直接 Supabase から取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Unauthorized access attempt to user creation API', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // リクエストボディのパースとバリデーション
    const { data: validatedData, error: validationError } = await parseAndValidate(
      request,
      userCreateSchema,
      'user creation'
    );

    if (validationError) {
      return validationError;
    }

    if (!validatedData) {
      return NextResponse.json(
        { error: 'Validation failed' },
        { status: 400 }
      );
    }

    const { displayID: originalDisplayID, name } = validatedData
    let displayID = originalDisplayID

    logger.userAction('user_creation', user.id, 'user', {
      displayID,
      name
    });

    // 既存のユーザーをPrismaでチェック
    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true
      }
    });

    if (existingUser) {
      logger.info('User already exists in database', { userId: user.id });
      return NextResponse.json({
        user: existingUser,
        message: 'User already exists'
      })
    }

    // @を除去してクリーンなIDを取得
    const cleanedDisplayId = cleanDisplayId(displayID);
    
    // displayIDの重複チェック（Prisma）
    const existingDisplayId = await prisma.user.findUnique({
      where: { displayID: cleanedDisplayId },
      select: { id: true }
    });

    if (existingDisplayId) {
      logger.warn('DisplayID already exists', { displayID: cleanedDisplayId, existingUserId: existingDisplayId.id });
      // 重複している場合は、エラーを返す
      return NextResponse.json(
        { 
          error: 'DisplayID already exists',
          message: 'このサービスIDは既に使用されています'
        },
        { status: 409 }
      );
    } else {
      displayID = cleanedDisplayId;
    }

    // 招待コードを生成
    const inviteCode = generateInviteCode();

    // Prismaトランザクションで全テーブルを一括作成
    const newUser = await prisma.$transaction(async (tx) => {
      // メインユーザー作成
      if (!user.email) {
        throw new Error('User email is required');
      }
      
      const createdUser = await tx.user.create({
        data: {
          id: user.id,
          displayID: displayID,
          email: user.email,
          name: name,
          createdBy: 'email',
          termsAcceptedAt: new Date(),
          inviteCode: inviteCode,
          userDevice: null,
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
                  // ingameId, vcId は構造化テーブルに移行済み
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

    // セキュリティログ - ユーザー作成成功
    const requestInfo = createRequestInfo(request);
    logger.userAction('user_creation', user.id, 'user', requestInfo);
    logger.database('INSERT', 'users', { userId: user.id, recordCount: 1 });

    // Google Analytics 4 イベント追跡
    // 注意: サーバーサイドでは直接gtagを呼べないため、
    // フロントエンドで追跡する必要があります

    return NextResponse.json({
      success: true,
      message: 'ユーザーが正常に作成されました',
      user: {
        id: newUser.id,
        displayID: newUser.displayID,
        name: newUser.name
      }
    });
    
  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'user_creation'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
