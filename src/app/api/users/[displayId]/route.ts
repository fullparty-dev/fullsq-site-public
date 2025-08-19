import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient, Prisma } from '@prisma/client';

// Helper type: user with all optional relations (safe for optional chaining)
type UserWithRelations = Prisma.UserGetPayload<{
  include: { 
    account: true; 
    gameProfile: { 
      include: { 
        gameIds: true; 
        vcIds: true; 
      } 
    }; 
    settings: true; 
    profile: true; 
  };
}>;

const prisma = new PrismaClient();

/**
 * displayIDでユーザーを取得するAPI
 * GET /api/users/[displayId]
 * Query Parameters:
 * - include: カンマ区切りで関連データを指定 (account,gameProfile,settings,profile)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params;
    const { searchParams } = new URL(request.url);
    const includeParam = searchParams.get('include') || '';

    console.log(`🔍 displayID "${displayId}" のユーザーを取得中...`);

    if (!displayId) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'displayIDが指定されていません' 
        },
        { status: 400 }
      );
    }

    // include 設定（Prismaの型に準拠）
    const includeOptions: Prisma.UserInclude = {};
    if (includeParam.includes('account')) includeOptions.account = true;
    if (includeParam.includes('gameProfile')) includeOptions.gameProfile = {
      include: {
        gameIds: true,
        vcIds: true,
      },
    };
    if (includeParam.includes('settings')) includeOptions.settings = true;
    if (includeParam.includes('profile')) includeOptions.profile = true;

    // ユーザーを取得 (idまたはnameで検索、大文字小文字を区別しない)
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: displayId },
          { name: { equals: displayId, mode: 'insensitive' } },
        ],
      },
      include: includeOptions,
    }) as UserWithRelations | null;

    if (!user) {
      console.log(`❌ displayID "${displayId}" のユーザーが見つかりません`);
      return NextResponse.json(
        { 
          success: false, 
          message: `displayID "${displayId}" のユーザーが見つかりません` 
        },
        { status: 404 }
      );
    }

    console.log(`✅ ユーザーを取得しました: ${user.name} (${displayId})`);

    // レスポンス用にデータを整形
    const formattedUser = {
      id: user.id,
      displayId: displayId,
      name: user.name,
      avatarUrl: user.avatarUrl,
      bannerUrl: user.bannerUrl,
      bio: user.bio,
      devices: user.devices,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      createdBy: user.createdBy,
      isFirstLoginComplete: user.isFirstLoginComplete,
      inviteCode: user.inviteCode,
      // 関連データ（リクエストされた場合のみ）
      ...(includeOptions.account && user.account && {
        account: {
          accountStatus: user.account.accountStatus,
          loginCount: user.account.loginCount,
          planType: user.account.planType,
          coinBalance: user.account.coinBalance,
          role: user.account.role,
          specialFlags: user.account.specialFlags,
        }
      }),
      ...(includeOptions.gameProfile && user.gameProfile && {
        gameProfile: {
          gameIds: user.gameProfile.gameIds || [],
          vcIds: user.gameProfile.vcIds || [],
          ownedGames: user.gameProfile.ownedGames,
          ownedVcTools: user.gameProfile.ownedVcTools,
          isDiscordLinked: user.gameProfile.isDiscordLinked,
          hostedPartyCount: user.gameProfile.hostedPartyCount,
          joinedPartyCount: user.gameProfile.joinedPartyCount,
          reputationScore: user.gameProfile.reputationScore,
        }
      }),
      ...(includeOptions.settings && user.settings && {
        settings: {
          notificationPrefs: user.settings.notificationPrefs,
          dmPreference: user.settings.dmPreference,
          friendRequestPreference: user.settings.friendRequestPreference,
        }
      }),
      ...(includeOptions.profile && user.profile && {
        profile: {
          learnedJoinProfile: user.profile.learnedJoinProfile,
          activeHoursHistogram: user.profile.activeHoursHistogram,
          playStyleTags: user.profile.playStyleTags,
          postStyleTags: user.profile.postStyleTags,
          joinStyleTags: user.profile.joinStyleTags,
        }
      }),
    };

    return NextResponse.json({
      success: true,
      message: `ユーザー "${displayId}" のデータを取得しました`,
      data: formattedUser,
      query: {
        displayId: displayId,
        include: includeParam
      }
    });

  } catch (error) {
    console.error('❌ ユーザー取得エラー:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'ユーザーデータの取得に失敗しました',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}