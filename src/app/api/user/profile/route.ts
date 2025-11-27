import { NextRequest, NextResponse } from 'next/server'

import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler'
import { createRequestInfo, parseAndValidate } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { notifyPartyMembersOfProfileUpdate } from '@/lib/realtime'
import { profileUpdateSchema } from '@/lib/validation/auth'
import { convertGameIdsToRecord, convertVcIdsToRecord } from '@/types/schema'

async function handleGET(request: NextRequest) {
  let user: { id: string } | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }


    logger.userAction('profile_fetch', user.id, 'profile');
    
    // セキュリティログ - 認証成功
    const requestInfo = createRequestInfo(request);
    logger.userAction('profile_access', user.id, 'user', requestInfo);

    // Prismaで型安全にデータを取得

    
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true,
          },
        },
        settings: true,
        profile: true
      }
    });

    if (!userData) {

      return NextResponse.json(
        { error: 'User not found', userId: user.id, shouldCreateUser: true },
        { status: 404 }
      )
    }

    // BAN状態チェック
    const accountStatus = userData.account?.accountStatus;
    if (accountStatus === 'banned') {
      // 最新のBAN理由を取得
      const latestBanLog = await prisma.adminLog.findFirst({
        where: {
          action: 'admin_user_ban',
          resource: 'user',
          resourceId: user.id
        },
        orderBy: {
          createdAt: 'desc'
        },
        select: {
          reason: true,
          createdAt: true
        }
      });


      logger.security('Banned user attempted to access profile', {
        userId: user.id,
        displayID: userData.displayID,
        accountStatus: accountStatus,
        userAgent: request.headers.get('user-agent')
      });

      return NextResponse.json(
        { 
          error: 'Account is banned',
          accountStatus: accountStatus,
          message: 'アカウントが停止されています',
          reason: latestBanLog?.reason || '理由が記録されていません'
        },
        { status: 403 }
      )
    }



    // データアクセスログ
    logger.database('SELECT', 'users', { userId: user.id, recordCount: 1 });

    // gameProfileのgameIdsとvcIdsをRecord型に変換
    // PrismaオブジェクトをJSONシリアライズ可能な形式に変換
    try {
      const transformedUserData = {
        id: userData.id,
      displayID: userData.displayID,
      name: userData.name,
      avatarUrl: userData.avatarUrl,
      bannerUrl: userData.bannerUrl,
      bio: userData.bio,
      clipUrl: userData.clipUrl,
      userDevice: userData.userDevice,
      createdAt: userData.createdAt.toISOString(),
      updatedAt: userData.updatedAt.toISOString(),
      createdBy: userData.createdBy,
      termsAcceptedAt: userData.termsAcceptedAt.toISOString(),
      isFirstLoginComplete: userData.isFirstLoginComplete,
      inviteCode: userData.inviteCode,
      usedInviteCode: userData.usedInviteCode,
      deletedAt: userData.deletedAt?.toISOString() || null,
      email: userData.email,
      account: userData.account ? {
        userId: userData.account.userId,
        accountStatus: userData.account.accountStatus,
        loginCount: userData.account.loginCount,
        lastLoginAt: userData.account.lastLoginAt?.toISOString() || null,
        firstLoginAt: userData.account.firstLoginAt?.toISOString() || null,
        planType: userData.account.planType,
        premiumStartAt: userData.account.premiumStartAt?.toISOString() || null,
        premiumEndAt: userData.account.premiumEndAt?.toISOString() || null,
        coinBalance: userData.account.coinBalance,
        role: userData.account.role,
        accountRestrictionLevel: userData.account.accountRestrictionLevel,
        specialFlags: userData.account.specialFlags,
        promoCodeHistory: userData.account.promoCodeHistory,
        updatedAt: userData.account.updatedAt.toISOString(),
        emailChangeToken: userData.account.emailChangeToken,
        emailChangeTokenExpires: userData.account.emailChangeTokenExpires?.toISOString() || null,
        pendingEmailChange: userData.account.pendingEmailChange,
      } : null,
      gameProfile: userData.gameProfile ? {
        userId: userData.gameProfile.userId,
        isDiscordLinked: userData.gameProfile.isDiscordLinked,
        lastMatchedUserIds: userData.gameProfile.lastMatchedUserIds,
        hostedPartyCount: userData.gameProfile.hostedPartyCount,
        joinedPartyCount: userData.gameProfile.joinedPartyCount,
        reputationScore: userData.gameProfile.reputationScore,
        // 評価機能は一時的に無効化されています
        goodEvaluations: 0, // userData.gameProfile.goodEvaluations,
        badEvaluations: 0, // userData.gameProfile.badEvaluations,
        joinedPartyIds: userData.gameProfile.joinedPartyIds,
        updatedAt: userData.gameProfile.updatedAt.toISOString(),
        gameIds: convertGameIdsToRecord(userData.gameProfile.gameIds),
        vcIds: convertVcIdsToRecord(userData.gameProfile.vcIds)
      } : null,
      settings: userData.settings ? {
        userId: userData.settings.userId,
        notificationPrefs: userData.settings.notificationPrefs,
        dmPreference: userData.settings.dmPreference,
        friendRequestPreference: userData.settings.friendRequestPreference,
        updatedAt: userData.settings.updatedAt.toISOString(),
      } : null,
      profile: userData.profile ? {
        userId: userData.profile.userId,
        updatedAt: userData.profile.updatedAt.toISOString(),
        learnedJoinProfile: userData.profile.learnedJoinProfile,
        activeHoursHistogram: userData.profile.activeHoursHistogram,
        learnedFilterBias: userData.profile.learnedFilterBias,
        playStyleTags: userData.profile.playStyleTags,
        postStyleTags: userData.profile.postStyleTags,
        joinStyleTags: userData.profile.joinStyleTags,
      } : null
    };

      return NextResponse.json({
        user: transformedUserData,
      });
    } catch (transformError) {
      // データ変換エラーの詳細をログに記録
      logger.error('Profile data transformation error', transformError instanceof Error ? transformError : new Error(String(transformError)));
      
      // エラーを再スローして外側のcatchブロックで処理
      throw transformError;
    }
    
  } catch (error) {
    return handleApiError(error, request, user?.id, {
      action: 'profile_fetch'
    });
  }
}

async function handlePUT(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      logger.security('Unauthorized profile update attempt', {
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
      profileUpdateSchema,
      'profile update'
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
    
    logger.userAction('profile_update', user.id, 'profile', {
      updatedFields: Object.keys(validatedData)
    });

    // プロフィールを更新
    const updates = Object.entries(validatedData).reduce((acc: Record<string, unknown>, [key, value]) => {
      if (value !== undefined) acc[key] = value;
      return acc;
    }, {});

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updates
    });

    // プロフィール更新をパーティメンバーに通知（非同期で実行、エラーは無視）
    void notifyPartyMembersOfProfileUpdate(user.id);

    return NextResponse.json({
      success: true,
      message: 'プロフィールを更新しました',
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        displayID: updatedUser.displayID,
        avatarUrl: updatedUser.avatarUrl,
        bannerUrl: updatedUser.bannerUrl,
        bio: updatedUser.bio
      }
    });
    
  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'profile_update'
    });
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
export const PUT = withAutoRestrictions(handlePUT); 