import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    console.log('📊 データベースからユーザー一覧を取得中...');

    // 全ユーザーを関連データと一緒に取得
    const users = await prisma.user.findMany({
      include: {
        account: true,
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true,
          },
        },
        settings: true,
        profile: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`✅ ${users.length}人のユーザーを取得しました`);

    // レスポンス用にデータを整形
    const formattedUsers = users.map(user => ({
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
      account: user.account ? {
        accountStatus: user.account.accountStatus,
        loginCount: user.account.loginCount,
        planType: user.account.planType,
        coinBalance: user.account.coinBalance,
        role: user.account.role,
        specialFlags: user.account.specialFlags,
      } : null,
      gameProfile: user.gameProfile ? {
        gameIds: user.gameProfile.gameIds,
        vcIds: user.gameProfile.vcIds,
        ownedGames: user.gameProfile.ownedGames,
        ownedVcTools: user.gameProfile.ownedVcTools,
        isDiscordLinked: user.gameProfile.isDiscordLinked,
        hostedPartyCount: user.gameProfile.hostedPartyCount,
        joinedPartyCount: user.gameProfile.joinedPartyCount,
        reputationScore: user.gameProfile.reputationScore,
      } : null,
      settings: user.settings ? {
        notificationPrefs: user.settings.notificationPrefs,
        dmPreference: user.settings.dmPreference,
        friendRequestPreference: user.settings.friendRequestPreference,
      } : null,
      profile: user.profile ? {
        learnedJoinProfile: user.profile.learnedJoinProfile,
        activeHoursHistogram: user.profile.activeHoursHistogram,
        playStyleTags: user.profile.playStyleTags,
        postStyleTags: user.profile.postStyleTags,
        joinStyleTags: user.profile.joinStyleTags,
      } : null,
    }));

    return NextResponse.json({
      success: true,
      message: `${users.length}人のユーザーデータを取得しました`,
      data: formattedUsers,
      stats: {
        totalUsers: users.length,
        mockUsers: users.filter(u => u.account?.specialFlags?.includes('mock_user')).length,
        withGameProfile: users.filter(u => u.gameProfile).length,
        withSettings: users.filter(u => u.settings).length,
        withProfile: users.filter(u => u.profile).length,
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