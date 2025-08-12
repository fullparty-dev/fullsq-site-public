const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkAllUsers() {
  try {
    console.log('🔍 データベース内の全ユーザーを確認中...');

    const users = await prisma.user.findMany({
      select: {
        id: true,
        displayID: true,
        name: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (users.length === 0) {
      console.log('✅ データベースにユーザーが存在しません');
      return;
    }

    console.log(`📊 全${users.length}人のユーザー:`);
    users.forEach((user, index) => {
      console.log(`${index + 1}. ID: ${user.id}`);
      console.log(`   displayID: ${user.displayID}`);
      console.log(`   name: ${user.name}`);
      console.log(`   created: ${user.createdAt}`);
      console.log('');
    });

    // tasu9exで検索
    console.log('🔍 "tasu9ex" で検索中...');
    const tasu9exUsers = await prisma.user.findMany({
      where: {
        OR: [
          { displayID: 'tasu9ex' },
          { displayID: '@tasu9ex' },
          { displayID: { contains: 'tasu9ex' } }
        ]
      },
      select: {
        id: true,
        displayID: true,
        name: true,
        createdAt: true,
      }
    });

    if (tasu9exUsers.length > 0) {
      console.log(`⚠️ "tasu9ex" を含むユーザーが${tasu9exUsers.length}人見つかりました:`);
      tasu9exUsers.forEach((user, index) => {
        console.log(`${index + 1}. ID: ${user.id}`);
        console.log(`   displayID: ${user.displayID}`);
        console.log(`   name: ${user.name}`);
        console.log(`   created: ${user.createdAt}`);
      });
    } else {
      console.log('✅ "tasu9ex" を含むユーザーは見つかりませんでした');
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAllUsers();
