const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function deleteUser(userId) {
  try {
    console.log(`🔍 ユーザーID "${userId}" を検索中...`);

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      console.log(`❌ ユーザーID "${userId}" が見つかりませんでした`);
      return;
    }

    console.log(`✅ ユーザーが見つかりました:`);
    console.log(`- ID: ${user.id}`);
    console.log(`- displayID: ${user.displayID}`);
    console.log(`- name: ${user.name}`);
    console.log(`- created: ${user.createdAt}`);

    // 削除実行
    await prisma.user.delete({
      where: { id: userId }
    });

    console.log(`✅ ユーザーを削除しました`);

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 削除対象のユーザーID
const targetUserId = 'a8dfcd1b-bcdf-4f16-bb01-d5ff9175f392';

deleteUser(targetUserId);
