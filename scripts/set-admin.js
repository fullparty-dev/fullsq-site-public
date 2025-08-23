const { PrismaClient } = require('@prisma/client');

// 環境変数の読み込み
require('dotenv').config();

const prisma = new PrismaClient();

async function setAdminRole(displayId) {
  try {
    console.log(`🔧 ${displayId}に管理者権限を付与中...`);

    // ユーザーを検索
    const user = await prisma.user.findUnique({
      where: { displayID: displayId },
      include: { account: true }
    });

    if (!user) {
      console.error(`❌ ユーザー ${displayId} が見つかりません`);
      return;
    }

    console.log(`👤 ユーザー情報:`);
    console.log(`   - ID: ${user.id}`);
    console.log(`   - 名前: ${user.name}`);
    console.log(`   - メール: ${user.email}`);
    console.log(`   - 現在のロール: ${user.account?.role || '未設定'}`);

    // アカウントが存在しない場合は作成
    if (!user.account) {
      console.log(`📝 アカウント情報を作成中...`);
      await prisma.userAccount.create({
        data: {
          userId: user.id,
          accountStatus: 'active',
          planType: 'free',
          coinBalance: 0,
          role: 'admin',
          accountRestrictionLevel: 'none',
          specialFlags: [],
          promoCodeHistory: [],
        }
      });
      console.log(`✅ アカウント情報を作成し、管理者権限を付与しました`);
    } else {
      // 既存のアカウントのロールを更新
      console.log(`🔄 既存のアカウントのロールを管理者に更新中...`);
      await prisma.userAccount.update({
        where: { userId: user.id },
        data: { role: 'admin' }
      });
      console.log(`✅ 管理者権限を付与しました`);
    }

    // 更新後の確認
    const updatedUser = await prisma.user.findUnique({
      where: { displayID: displayId },
      include: { account: true }
    });

    console.log(`\n✅ 更新完了:`);
    console.log(`   - ユーザー: ${updatedUser.name} (@${updatedUser.displayID})`);
    console.log(`   - 新しいロール: ${updatedUser.account?.role}`);

  } catch (error) {
    console.error('❌ 管理者権限付与エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// コマンドライン引数からdisplayIDを取得
const displayId = process.argv[2];

if (!displayId) {
  console.error('❌ 使用方法: node scripts/set-admin.js <displayID>');
  console.error('例: node scripts/set-admin.js tasu9ex');
  process.exit(1);
}

// スクリプト実行
setAdminRole(displayId);
