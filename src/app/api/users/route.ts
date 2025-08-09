import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * ユーザー一覧を取得するAPI
 * GET /api/users
 * Query Parameters:
 * - include: カンマ区切りで関連データを指定 (account,gameProfile,settings,profile)
 * - limit: 取得件数制限 (デフォルト: 50)
 * - offset: オフセット (デフォルト: 0)
 * - search: displayIDまたは名前で検索
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // クエリパラメータの解析
    const includeParam = searchParams.get('include') || '';
    const limitParam = parseInt(searchParams.get('limit') || '50');
    const offsetParam = parseInt(searchParams.get('offset') || '0');
    const searchParam = searchParams.get('search') || '';

    console.log('👥 ユーザー一覧を取得中...', {
      include: includeParam,
      limit: limitParam,
      offset: offsetParam,
      search: searchParam
    });

    // include 設定（Prisma の include 型に合わせる）
    const includeOptions: Prisma.UserInclude = {};
    if (includeParam.includes('account')) includeOptions.account = true;
    if (includeParam.includes('gameProfile')) includeOptions.gameProfile = true;
    if (includeParam.includes('settings')) includeOptions.settings = true;
    if (includeParam.includes('profile')) includeOptions.profile = true;

    // 検索条件
    const whereCondition: Prisma.UserWhereInput = {};
    if (searchParam) {
      whereCondition.OR = [
        {
          displayID: {
            contains: searchParam,
            mode: 'insensitive'
          }
        },
        {
          name: {
            contains: searchParam,
            mode: 'insensitive'
          }
        }
      ];
    }

    // ユーザーを取得
    const [usersRaw, totalCount] = await Promise.all([
      prisma.user.findMany({
        where: whereCondition,
        include: includeOptions,
        take: Math.min(limitParam, 100), // 最大100件まで
        skip: offsetParam,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where: whereCondition }),
    ]);

    // 型: すべてのリレーションを含む形に揃えておく（実際にincludeされていない場合はundefined/null）
    type UserWithAll = Prisma.UserGetPayload<{
      include: { account: true; gameProfile: true; settings: true; profile: true };
    }>;
    const users = usersRaw as unknown as UserWithAll[];

    console.log(`✅ ${users.length}人のユーザーを取得しました (全${totalCount}人中)`);

    // レスポンス用にデータを整形
    const formattedUsers = users.map((user) => ({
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
    }));

    return NextResponse.json({
      success: true,
      message: `${users.length}人のユーザーデータを取得しました`,
      data: formattedUsers,
      pagination: {
        total: totalCount,
        limit: limitParam,
        offset: offsetParam,
        hasMore: offsetParam + users.length < totalCount
      },
      query: {
        include: includeParam,
        search: searchParam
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