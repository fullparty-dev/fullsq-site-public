const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function deleteTasu9exUsers() {
  try {
    console.log('🔍 tasu9exを含むユーザーを検索中...');

    const tasu9exUsers = await prisma.user.findMany({
      where: {
        displayID: {
          contains: 'tasu9ex'
        }
      },
      select: {
        id: true,
        displayID: true,
        name: true,
        createdAt: true,
      }
    });

    if (tasu9exUsers.length === 0) {
      console.log('✅ tasu9exを含むユーザーは見つかりませんでした');
      return;
    }

    console.log(`⚠️ tasu9exを含むユーザーが${tasu9exUsers.length}人見つかりました:`);
    tasu9exUsers.forEach((user, index) => {
      console.log(`${index + 1}. ID: ${user.id}`);
      console.log(`   displayID: ${user.displayID}`);
      console.log(`   name: ${user.name}`);
      console.log(`   created: ${user.createdAt}`);
    });

    console.log('🗑️ これらのユーザーを削除します...');

    for (const user of tasu9exUsers) {
      await prisma.user.delete({
        where: { id: user.id }
      });
      console.log(`✅ ユーザー ${user.displayID} を削除しました`);
    }

    console.log('✅ すべてのtasu9exユーザーを削除しました');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

deleteTasu9exUsers();
