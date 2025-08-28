const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function deleteParties() {
  try {
    console.log('パーティデータの削除を開始します...');

    // 削除前のデータ数を確認
    const partyCount = await prisma.party.count();
    const partyMemberCount = await prisma.partyMember.count();
    const matchHistoryCount = await prisma.matchHistory.count();

    console.log(`削除前のデータ数:`);
    console.log(`- パーティ: ${partyCount}件`);
    console.log(`- パーティメンバー: ${partyMemberCount}件`);
    console.log(`- マッチ履歴: ${matchHistoryCount}件`);

    // 確認プロンプト
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await new Promise((resolve) => {
      rl.question('本当に全てのパーティデータを削除しますか？ (yes/no): ', resolve);
    });

    rl.close();

    if (answer.toLowerCase() !== 'yes') {
      console.log('削除をキャンセルしました。');
      return;
    }

    // 削除実行
    console.log('データを削除中...');

    // 外部キー制約があるため、順序を考慮して削除
    // 1. マッチ履歴を削除
    const deletedMatchHistory = await prisma.matchHistory.deleteMany({});
    console.log(`マッチ履歴を削除しました: ${deletedMatchHistory.count}件`);

    // 2. パーティメンバーを削除
    const deletedPartyMembers = await prisma.partyMember.deleteMany({});
    console.log(`パーティメンバーを削除しました: ${deletedPartyMembers.count}件`);

    // 3. パーティを削除
    const deletedParties = await prisma.party.deleteMany({});
    console.log(`パーティを削除しました: ${deletedParties.count}件`);

    // 削除後の確認
    const remainingPartyCount = await prisma.party.count();
    const remainingPartyMemberCount = await prisma.partyMember.count();
    const remainingMatchHistoryCount = await prisma.matchHistory.count();

    console.log(`\n削除後のデータ数:`);
    console.log(`- パーティ: ${remainingPartyCount}件`);
    console.log(`- パーティメンバー: ${remainingPartyMemberCount}件`);
    console.log(`- マッチ履歴: ${remainingMatchHistoryCount}件`);

    console.log('\n✅ パーティデータの削除が完了しました！');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
deleteParties();
