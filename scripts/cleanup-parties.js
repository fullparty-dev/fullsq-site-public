const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanupParties() {
  try {
    console.log('🗑️ パーティデータの削除を開始します...');

    // パーティメンバーを先に削除（外部キー制約のため）
    console.log('📋 パーティメンバーを削除中...');
    const deletedMembers = await prisma.partyMember.deleteMany({});
    console.log(`✅ ${deletedMembers.count}件のパーティメンバーを削除しました`);

    // パーティを削除
    console.log('🎮 パーティを削除中...');
    const deletedParties = await prisma.party.deleteMany({});
    console.log(`✅ ${deletedParties.count}件のパーティを削除しました`);

    console.log('🎉 パーティデータの削除が完了しました！');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプトを実行
cleanupParties();
