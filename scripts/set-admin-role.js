require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function setAdminRole(userIdOrDisplayId) {
  try {
    console.log(`🔧 管理者権限を設定中: ${userIdOrDisplayId}`);

    // ユーザーを検索（IDまたは表示IDで）
    let user;
    
    // まず表示IDで検索
    user = await prisma.user.findUnique({
      where: { displayID: userIdOrDisplayId },
      include: { account: true }
    });

    // 表示IDで見つからない場合は、IDとして検索
    if (!user) {
      user = await prisma.user.findUnique({
        where: { id: userIdOrDisplayId },
        include: { account: true }
      });
    }

    if (!user) {
      console.log(`❌ ユーザーが見つかりませんでした: ${userIdOrDisplayId}`);
      console.log('表示IDまたはユーザーIDを確認してください');
      return;
    }

    console.log(`✅ ユーザーが見つかりました:`);
    console.log(`- ID: ${user.id}`);
    console.log(`- 表示ID: ${user.displayID}`);
    console.log(`- 名前: ${user.name}`);
    console.log(`- 現在の権限: ${user.account?.role || '未設定'}`);

    // 既に管理者権限があるかチェック
    if (user.account?.role === 'admin') {
      console.log('ℹ️ 既に管理者権限が設定されています');
      return;
    }

    // アカウントレコードが存在しない場合は作成
    if (!user.account) {
      console.log('📝 アカウントレコードを作成中...');
      await prisma.userAccount.create({
        data: {
          userId: user.id,
          accountStatus: 'active',
          planType: 'FREE',
          role: 'admin',
          accountRestrictionLevel: 'none',
          specialFlags: [],
          promoCodeHistory: []
        }
      });
    } else {
      // 既存のアカウントレコードを更新
      console.log('📝 アカウントレコードを更新中...');
      await prisma.userAccount.update({
        where: { userId: user.id },
        data: { role: 'admin' }
      });
    }

    console.log('✅ 管理者権限を設定しました！');
    console.log(`ユーザー "${user.name}" (@${user.displayID}) が管理者になりました`);

    // 確認のため再取得
    const updatedUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    console.log(`確認 - 現在の権限: ${updatedUser.account?.role}`);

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
  console.log('使用方法: node scripts/set-admin-role.js <userId|displayId>');
  console.log('');
  console.log('例:');
  console.log('  node scripts/set-admin-role.js abc123');
  console.log('  node scripts/set-admin-role.js clm1234567890abcdef');
  process.exit(1);
}

// 確認プロンプト
console.log('⚠️ このスクリプトはユーザーに管理者権限を付与します');
console.log('');
console.log('管理者権限により以下が可能になります:');
console.log('  - ユーザー管理画面へのアクセス');
console.log('  - ユーザーアカウントの削除');
console.log('  - システム管理機能の利用');
console.log('');
console.log(`対象: ${targetUser}`);
console.log('');
console.log('続行しますか？ (y/N): ');

process.stdin.once('data', (data) => {
  const input = data.toString().trim().toLowerCase();
  if (input === 'y' || input === 'yes') {
    setAdminRole(targetUser);
  } else {
    console.log('❌ 操作をキャンセルしました');
    process.exit(0);
  }
});
