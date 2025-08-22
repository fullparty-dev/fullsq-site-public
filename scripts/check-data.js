const { PrismaClient } = require('@prisma/client');

// 環境変数の読み込み
require('dotenv').config();

const prisma = new PrismaClient();

async function checkData() {
  try {
    console.log('🔍 データベースの状態を確認中...\n');

    // ユーザー数
    const userCount = await prisma.user.count();
    console.log(`👥 ユーザー数: ${userCount}`);

    // パーティ数
    const partyCount = await prisma.party.count();
    console.log(`🎮 パーティ数: ${partyCount}`);

    // パーティメンバー数
    const partyMemberCount = await prisma.partyMember.count();
    console.log(`👤 パーティメンバー数: ${partyMemberCount}`);

    // ユーザーアカウント数
    const userAccountCount = await prisma.userAccount.count();
    console.log(`💳 ユーザーアカウント数: ${userAccountCount}`);

    // ゲームプロフィール数
    const gameProfileCount = await prisma.userGameProfile.count();
    console.log(`🎯 ゲームプロフィール数: ${gameProfileCount}`);

    // ユーザー設定数
    const userSettingsCount = await prisma.userSettings.count();
    console.log(`⚙️ ユーザー設定数: ${userSettingsCount}`);

    // 通知数
    const notificationCount = await prisma.notification.count();
    console.log(`🔔 通知数: ${notificationCount}`);

    // ダイレクトメッセージ数
    const dmCount = await prisma.directMessage.count();
    console.log(`💬 ダイレクトメッセージ数: ${dmCount}`);

    // パーティチャットメッセージ数
    const partyChatCount = await prisma.partyChatMessage.count();
    console.log(`💬 パーティチャットメッセージ数: ${partyChatCount}`);

    // レポート数
    const reportCount = await prisma.reportLog.count();
    console.log(`🚨 レポート数: ${reportCount}`);

    // コイントランザクション数
    const coinTransactionCount = await prisma.coinTransaction.count();
    console.log(`💰 コイントランザクション数: ${coinTransactionCount}`);

    // ユーザー関係数
    const userRelationCount = await prisma.userRelation.count();
    console.log(`🤝 ユーザー関係数: ${userRelationCount}`);

    // アイテム数
    const itemCount = await prisma.item.count();
    console.log(`🎁 アイテム数: ${itemCount}`);

    // ユーザーアイテム数
    const userItemCount = await prisma.userItem.count();
    console.log(`🎁 ユーザーアイテム数: ${userItemCount}`);

    // ユーザー詳細情報
    console.log('\n📊 ユーザー詳細情報:');
    const users = await prisma.user.findMany({
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        hostedParties: {
          include: {
            members: true
          }
        },
        partyMembers: {
          include: {
            party: true
          }
        }
      }
    });

    users.forEach(user => {
      console.log(`\n👤 ${user.name} (${user.displayID})`);
      console.log(`   - 作成日: ${user.createdAt}`);
      console.log(`   - ロール: ${user.account?.role || '未設定'}`);
      console.log(`   - ホストしたパーティ数: ${user.hostedParties.length}`);
      console.log(`   - 参加したパーティ数: ${user.partyMembers.length}`);
      console.log(`   - ゲームプロフィール: ${user.gameProfile ? 'あり' : 'なし'}`);
      console.log(`   - 設定: ${user.settings ? 'あり' : 'なし'}`);
    });

    // パーティ詳細情報
    if (partyCount > 0) {
      console.log('\n🎮 パーティ詳細情報:');
      const parties = await prisma.party.findMany({
        include: {
          host: true,
          members: {
            include: {
              user: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 5
      });

      parties.forEach(party => {
        console.log(`\n🎯 ${party.gameTitle} (${party.type})`);
        console.log(`   - ホスト: ${party.host.name}`);
        console.log(`   - 作成日: ${party.createdAt}`);
        console.log(`   - メンバー数: ${party.members.length}/${party.maxMembers}`);
        console.log(`   - ステータス: ${party.status}`);
      });
    }

  } catch (error) {
    console.error('❌ データ確認エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
checkData();
