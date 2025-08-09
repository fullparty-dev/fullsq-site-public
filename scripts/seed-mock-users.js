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

// モックユーザーデータ（架空のメール・パスワード付き）
const mockUsers = [
  {
    id: "user1", 
    email: "tasuku.mock@example.com",
    password: "mockpass123",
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
    id: "user2",
    email: "yuki.mock@example.com", 
    password: "mockpass456",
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

async function seedMockUsers() {
  console.log('🌱 モックユーザーデータをシード中...');

  try {
    for (const mockUser of mockUsers) {
      console.log(`\n📝 ユーザー作成中: ${mockUser.userData.name}`);

      // 1. Supabaseでユーザーを作成
      const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email: mockUser.email,
        password: mockUser.password,
        email_confirm: true, // メール確認をスキップ
        user_metadata: {
          name: mockUser.userData.name,
        }
      });

      if (authError) {
        console.error(`❌ Supabase認証ユーザー作成エラー:`, authError);
        continue;
      }

      const userId = authUser.user.id;
      console.log(`✅ Supabase認証ユーザー作成完了: ${userId}`);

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
      console.log(`✅ Userテーブル作成完了: ${user.name}`);

      // 3. UserAccountを作成
      await prisma.userAccount.create({
        data: {
          userId: userId,
          accountStatus: 'active',
          loginCount: 0,
          planType: 'free',
          coinBalance: 100, // 初期コイン
          role: 'user',
          accountRestrictionLevel: 'none',
          specialFlags: ['mock_user'], // モックユーザーフラグ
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

      console.log(`🎉 ${mockUser.userData.name} の全データ作成完了！`);
    }

    console.log('\n🌟 全てのモックユーザーデータのシードが完了しました！');
    console.log('\n📋 作成されたユーザー:');
    mockUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.userData.name}`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   🔑 Password: ${user.password}`);
    });

  } catch (error) {
    console.error('❌ シード実行中にエラーが発生:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
seedMockUsers();