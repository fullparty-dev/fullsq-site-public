import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * displayIDでユーザーを取得するAPI
 * GET /api/users/[displayId]
 * Query Parameters:
 * - include: カンマ区切りで関連データを指定 (account,gameProfile,settings,profile)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { displayId: string } }
) {
  try {
    const displayId = params.displayId;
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

    // include 設定
    const includeOptions: any = {};
    if (includeParam.includes('account')) includeOptions.account = true;
    if (includeParam.includes('gameProfile')) includeOptions.gameProfile = true;
    if (includeParam.includes('settings')) includeOptions.settings = true;
    if (includeParam.includes('profile')) includeOptions.profile = true;

    // ユーザーを取得 (大文字小文字を区別しない)
    const user = await prisma.user.findFirst({
      where: {
        displayID: {
          equals: displayId,
          mode: 'insensitive'
        }
      },
      include: includeOptions
    });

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

    console.log(`✅ ユーザーを取得しました: ${user.name} (${user.displayID})`);

    // レスポンス用にデータを整形
    const formattedUser = {
      id: user.id,
      displayID: user.displayID,
      name: user.name,
      avatarUrl: user.avatarUrl,
      bannerUrl: user.bannerUrl,
      bio: user.bio,
      clipUrl: user.clipUrl,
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
          ingameId: user.gameProfile.ingameId,
          vcId: user.gameProfile.vcId,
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
      message: `ユーザー "${user.displayID}" のデータを取得しました`,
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