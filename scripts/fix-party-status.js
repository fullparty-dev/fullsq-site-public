const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixPartyStatus() {
  try {
    console.log('🔧 パーティステータスの統一を開始...');

    // 小文字の'open'ステータスのパーティを取得
    const openParties = await prisma.party.findMany({
      where: {
        status: 'open'
      },
      select: {
        id: true,
        gameTitle: true,
        status: true,
        createdAt: true
      }
    });

    console.log(`📊 小文字'open'ステータスのパーティ数: ${openParties.length}`);

    if (openParties.length > 0) {
      console.log('📋 修正対象パーティ:');
      openParties.forEach((party, index) => {
        console.log(`  ${index + 1}. ${party.id} (${party.gameTitle}) - ${party.status}`);
      });

      // ステータスを大文字の'OPEN'に更新
      const updateResult = await prisma.party.updateMany({
        where: {
          status: 'open'
        },
        data: {
          status: 'OPEN'
        }
      });

      console.log(`✅ ${updateResult.count}件のパーティステータスを'OPEN'に更新しました`);
    } else {
      console.log('✅ 修正対象のパーティはありません');
    }

    // 他のステータスも確認
    const allStatuses = await prisma.party.groupBy({
      by: ['status'],
      _count: {
        status: true
      }
    });

    console.log('\n📊 全パーティのステータス分布:');
    allStatuses.forEach(status => {
      console.log(`  ${status.status}: ${status._count.status}件`);
    });

  } catch (error) {
    console.error('❌ エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixPartyStatus();
