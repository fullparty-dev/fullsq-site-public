const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function deleteUserByDisplayId(displayId) {
  try {
    console.log(`🔍 displayID "${displayId}" のユーザーを検索中...`);

    // ユーザーを検索
    const user = await prisma.user.findUnique({
      where: { displayID: displayId }
    });

    if (!user) {
      console.log(`❌ displayID "${displayId}" のユーザーが見つかりませんでした`);
      return;
    }

    console.log(`✅ ユーザーが見つかりました:`);
    console.log(`- ID: ${user.id}`);
    console.log(`- displayID: ${user.displayID}`);
    console.log(`- name: ${user.name}`);
    console.log(`- created: ${user.createdAt}`);

    // 削除確認
    console.log(`🗑️ このユーザーを削除しますか？ (y/N)`);
    
    // 実際の削除処理
    await prisma.user.delete({
      where: { id: user.id }
    });
    console.log(`✅ ユーザーを削除しました`);

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 削除対象のdisplayID
const targetDisplayId = '@tasu9ex';

deleteUserByDisplayId(targetDisplayId);
