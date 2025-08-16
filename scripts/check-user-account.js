require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserAccount(userIdOrDisplayId) {
  try {
    console.log(`🔍 ユーザーアカウント情報を確認中: ${userIdOrDisplayId}`);

    // ユーザーを検索（IDまたは表示IDで）
    let user;
    
    // まず表示IDで検索
    user = await prisma.user.findUnique({
      where: { displayID: userIdOrDisplayId },
      include: { 
        account: true,
        gameProfile: true,
        settings: true
      }
    });

    // 表示IDで見つからない場合は、IDとして検索
    if (!user) {
      user = await prisma.user.findUnique({
        where: { id: userIdOrDisplayId },
        include: { 
          account: true,
          gameProfile: true,
          settings: true
        }
      });
    }

    if (!user) {
      console.log(`❌ ユーザーが見つかりませんでした: ${userIdOrDisplayId}`);
      return;
    }

    console.log(`✅ ユーザー情報:`);
    console.log(`- ID: ${user.id}`);
    console.log(`- 表示ID: ${user.displayID}`);
    console.log(`- 名前: ${user.name}`);
    console.log(`- 作成日: ${user.createdAt}`);
    console.log(`- 更新日: ${user.updatedAt}`);

    console.log(`\n📋 アカウント情報:`);
    if (user.account) {
      console.log(`- アカウントステータス: ${user.account.accountStatus}`);
      console.log(`- 権限: ${user.account.role}`);
      console.log(`- プラン: ${user.account.planType}`);
      console.log(`- ログイン回数: ${user.account.loginCount}`);
      console.log(`- 最終ログイン: ${user.account.lastLoginAt || 'なし'}`);
      console.log(`- 初回ログイン: ${user.account.firstLoginAt || 'なし'}`);
      console.log(`- コイン残高: ${user.account.coinBalance}`);
      console.log(`- 制限レベル: ${user.account.accountRestrictionLevel}`);
      console.log(`- 特別フラグ: ${user.account.specialFlags.join(', ') || 'なし'}`);
      console.log(`- プロモコード履歴: ${user.account.promoCodeHistory.join(', ') || 'なし'}`);
    } else {
      console.log(`❌ アカウントレコードが存在しません`);
    }

    console.log(`\n🎮 ゲームプロフィール:`);
    if (user.gameProfile) {
      console.log(`- 主催パーティ数: ${user.gameProfile.hostedPartyCount}`);
      console.log(`- 参加パーティ数: ${user.gameProfile.joinedPartyCount}`);
      console.log(`- 評価スコア: ${user.gameProfile.reputationScore}`);
      console.log(`- Discord連携: ${user.gameProfile.isDiscordLinked ? 'あり' : 'なし'}`);
    } else {
      console.log(`❌ ゲームプロフィールが存在しません`);
    }

    console.log(`\n⚙️ 設定情報:`);
    if (user.settings) {
      console.log(`- DM設定: ${user.settings.dmPreference}`);
      console.log(`- フレンド申請設定: ${user.settings.friendRequestPreference}`);
    } else {
      console.log(`❌ 設定情報が存在しません`);
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// コマンドライン引数からユーザーIDまたは表示IDを取得
const targetUser = process.argv[2];

if (!targetUser) {
  console.error('❌ ユーザーIDまたは表示IDを指定してください');
  console.log('使用方法: node scripts/check-user-account.js <userId|displayId>');
  console.log('');
  console.log('例:');
  console.log('  node scripts/check-user-account.js tasu9ex');
  console.log('  node scripts/check-user-account.js 6be47d40-32c1-44c9-bcb0-fa022a78f262');
  process.exit(1);
}

checkUserAccount(targetUser);
