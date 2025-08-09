require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const prisma = new PrismaClient();

// Supabaseクライアント（管理者権限）
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// displayID付きのモックユーザーデータ
const mockUsersWithDisplayID = [
  {
    email: "tasuku.mock@example.com",
    userData: {
      displayID: "P1",
      name: "たすくたすくたすく",
      avatarUrl: "/mock/avatar.png", 
      bannerUrl: "/mock/banner.png",
      bio: "よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！よろしくお願いします！",
      devices: ["PC"],
      createdBy: "email",
      termsAcceptedAt: new Date().toISOString(),
      isFirstLoginComplete: true,
      inviteCode: "ABC123",
      clipUrl: "/mock/clip.mp4",
    },
    gameProfile: {
      ingameId: { "Apex Legends": "tasuku123" },
      vcId: { Discord: "tasuku_discord" },
      ownedGames: ["Apex Legends"],
      ownedVcTools: ["Discord"],
      isDiscordLinked: true,
      lastMatchedUserIds: [],
      hostedPartyCount: 0,
      joinedPartyCount: 0,
      reputationScore: 100,
      joinedPartyIds: [],
    }
  },
  {
    email: "yuki.mock@example.com",
    userData: {
      displayID: "P2",
      name: "YukiYukiYukiYukiYukiYuki",
      avatarUrl: "https://ui-avatars.com/api/?name=Yuki&background=random",
      bannerUrl: "https://ui-avatars.com/api/?name=Yuki&background=random",
      bio: "YukiYukiYukiYukiYukiYukiYukiYukiYukiYukiYukiYukiYukiYukiYukiYuki",
      devices: ["PS"],
      createdBy: "google", 
      termsAcceptedAt: new Date().toISOString(),
      isFirstLoginComplete: true,
      inviteCode: "XYZ456",
      clipUrl: "/mock/clip.mp4",
    },
    gameProfile: {
      ingameId: { "VALORANT": "yuuki_vlr" },
      vcId: { Discord: "yuuki_discord" },
      ownedGames: ["VALORANT"],
      ownedVcTools: ["Discord"],
      isDiscordLinked: true,
      lastMatchedUserIds: [],
      hostedPartyCount: 0,
      joinedPartyCount: 0,
      reputationScore: 90,
      joinedPartyIds: [],
    }
  }
];

async function restoreUsersWithDisplayID() {
  console.log('🔄 displayID付きユーザーデータを復元中...\n');

  try {
    // 既存のSupabase Authユーザーを取得
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Auth ユーザー取得エラー:', authError);
      return;
    }

    console.log(`👤 Supabase Authユーザー: ${authUsers.users.length}人`);

    for (const mockUser of mockUsersWithDisplayID) {
      console.log(`\n📝 ユーザー復元中: ${mockUser.userData.name}`);

      // 対応するAuthユーザーを検索
      const authUser = authUsers.users.find(u => u.email === mockUser.email);
      
      if (!authUser) {
        console.log(`⚠️ Authユーザーが見つかりません: ${mockUser.email}`);
        continue;
      }

      const userId = authUser.id;
      console.log(`✅ AuthユーザーID: ${userId}`);

      // 2. Prismaでユーザーデータを作成
      const userData = {
        id: userId,
        ...mockUser.userData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const user = await prisma.user.create({
        data: userData
      });
      console.log(`✅ Userテーブル作成完了: ${user.name} (displayID: ${user.displayID})`);

      // 3. UserAccountを作成
      await prisma.userAccount.create({
        data: {
          userId: userId,
          accountStatus: 'active',
          loginCount: 0,
          planType: 'free',
          coinBalance: 100,
          role: 'user',
          accountRestrictionLevel: 'none',
          specialFlags: ['mock_user'],
          promoCodeHistory: [],
        }
      });
      console.log(`✅ UserAccountテーブル作成完了`);

      // 4. UserGameProfileを作成
      await prisma.userGameProfile.create({
        data: {
          userId: userId,
          ...mockUser.gameProfile,
          updatedAt: new Date(),
        }
      });
      console.log(`✅ UserGameProfileテーブル作成完了`);

      // 5. UserSettingsを作成
      await prisma.userSettings.create({
        data: {
          userId: userId,
          notificationPrefs: {
            dm: true,
            partyInvite: true,
            matchSuccess: true,
          },
          dmPreference: 'anyone',
          friendRequestPreference: 'anyone',
          updatedAt: new Date(),
        }
      });
      console.log(`✅ UserSettingsテーブル作成完了`);

      // 6. UserProfileを作成
      await prisma.userProfile.create({
        data: {
          userId: userId,
          learnedJoinProfile: {
            type: 'casual',
            requireFull: false,
            vcTool: 'discord'
          },
          activeHoursHistogram: {
            20: 10,
            21: 15,
            22: 20,
            23: 15,
          },
          learnedFilterBias: [],
          playStyleTags: ['連携重視', 'エンジョイ勢'],
          postStyleTags: ['カジュアル'],
          joinStyleTags: ['気軽に参加'],
          updatedAt: new Date(),
        }
      });
      console.log(`✅ UserProfileテーブル作成完了`);

      console.log(`🎉 ${mockUser.userData.name} の全データ復元完了！`);
    }

    console.log('\n🌟 displayID付きユーザーデータの復元が完了しました！');

    // 最終確認
    const users = await prisma.user.findMany({
      select: {
        id: true,
        displayID: true,
        name: true,
        avatarUrl: true,
      }
    });

    console.log('\n📋 復元されたユーザー:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.displayID} - ${user.name}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   アバター: ${user.avatarUrl}`);
    });

  } catch (error) {
    console.error('❌ 復元処理でエラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

restoreUsersWithDisplayID();