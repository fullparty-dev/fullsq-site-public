const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkSpecificDisplayId(searchTerm) {
  try {
    console.log(`🔍 "${searchTerm}" で検索中...`);

    // 完全一致
    const exactMatch = await prisma.user.findUnique({
      where: { displayID: searchTerm }
    });

    if (exactMatch) {
      console.log(`✅ 完全一致: ${exactMatch.displayID}`);
    } else {
      console.log(`❌ 完全一致: 見つかりません`);
    }

    // 部分一致
    const partialMatches = await prisma.user.findMany({
      where: {
        displayID: {
          contains: searchTerm
        }
      },
      select: {
        id: true,
        displayID: true,
        name: true
      }
    });

    if (partialMatches.length > 0) {
      console.log(`⚠️ 部分一致 (${partialMatches.length}件):`);
      partialMatches.forEach((user, index) => {
        console.log(`  ${index + 1}. ${user.displayID} (${user.name})`);
      });
    } else {
      console.log(`✅ 部分一致: 見つかりません`);
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 検索対象
const searchTerm = 'as_';

checkSpecificDisplayId(searchTerm);
