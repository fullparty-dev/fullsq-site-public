const { createClient } = require('@supabase/supabase-js');
const { PrismaClient } = require('@prisma/client');

// 環境変数の読み込み
require('dotenv').config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const prisma = new PrismaClient();

async function syncUsers() {
  try {
    console.log('🔄 ユーザー同期を開始します...');

    // Supabaseの認証ユーザーを取得
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Supabase認証ユーザー取得エラー:', authError);
      return;
    }

    console.log(`📊 Supabase認証ユーザー数: ${authUsers.users.length}`);

    // アプリケーションユーザーを取得
    const appUsers = await prisma.user.findMany();
    console.log(`📊 アプリケーションユーザー数: ${appUsers.length}`);

    // 既存のユーザーIDを取得
    const existingUserIds = new Set(appUsers.map(user => user.id));

    // 同期が必要なユーザーを特定
    const usersToSync = authUsers.users.filter(authUser => {
      // メール認証が完了しているユーザーのみ
      return authUser.email_confirmed_at && !existingUserIds.has(authUser.id);
    });

    console.log(`🔄 同期対象ユーザー数: ${usersToSync.length}`);

    if (usersToSync.length === 0) {
      console.log('✅ 同期が必要なユーザーはありません');
      return;
    }

    // ユーザーを同期
    for (const authUser of usersToSync) {
      try {
        console.log(`🔄 ユーザー同期中: ${authUser.email} (${authUser.id})`);

        // ユーザーを作成
        const newUser = await prisma.user.create({
          data: {
            id: authUser.id,
            displayID: authUser.user_metadata?.displayID || `user${authUser.id.substring(0, 8)}`,
            name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
            createdBy: authUser.id,
            termsAcceptedAt: new Date(),
            inviteCode: `invite_${Math.random().toString(36).substring(2, 15)}`,
            isFirstLoginComplete: false,
          }
        });

        // ユーザーアカウントを作成
        await prisma.userAccount.create({
          data: {
            userId: authUser.id,
            accountStatus: 'active',
            planType: 'FREE',
            role: 'user', // デフォルトはuser
            loginCount: 0,
            firstLoginAt: authUser.created_at ? new Date(authUser.created_at) : new Date(),
          }
        });

        // ゲームプロフィールを作成
        await prisma.userGameProfile.create({
          data: {
            userId: authUser.id,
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

        // 設定を作成
        await prisma.userSettings.create({
          data: {
            userId: authUser.id,
            notificationPrefs: {},
            dmPreference: 'anyone',
            friendRequestPreference: 'anyone',
          }
        });

        console.log(`✅ ユーザー同期完了: ${authUser.email}`);

      } catch (error) {
        console.error(`❌ ユーザー同期エラー (${authUser.email}):`, error);
      }
    }

    // tasu9exユーザーのroleをadminに設定
    const tasu9exUser = await prisma.user.findFirst({
      where: {
        OR: [
          { displayID: 'tasu9ex' },
          { name: 'tasu9ex' }
        ]
      }
    });

    if (tasu9exUser) {
      await prisma.userAccount.update({
        where: { userId: tasu9exUser.id },
        data: { role: 'admin' }
      });
      console.log('✅ tasu9exユーザーのroleをadminに設定しました');
    } else {
      console.log('⚠️ tasu9exユーザーが見つかりません');
    }

    console.log('🎉 ユーザー同期が完了しました');

  } catch (error) {
    console.error('❌ 同期エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
syncUsers();
