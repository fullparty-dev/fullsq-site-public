import { previewAutoCleanup } from '../src/lib/auto-cleanup';

async function main() {
  console.log('--- Auto cleanup preview ---\n');
  
  try {
    const result = await previewAutoCleanup();
    
    console.log(`System Admin ID: ${result.systemAdminId}`);
    console.log(`基準時刻: ${new Date().toISOString()}`);
    console.log(`3時間前: ${result.threeHoursAgo.toISOString()}`);
    console.log(`12時間前: ${result.twelveHoursAgo.toISOString()}\n`);
    
    console.log(`【今すぐパーティ（3時間経過）】`);
    if (result.nowParties.length === 0) {
      console.log('  対象なし');
    } else {
      result.nowParties.forEach((party) => {
        console.log(`  - ${party.gameTitle}`);
        console.log(`    ID: ${party.id}`);
        console.log(`    開始時刻: ${party.startAt.toISOString()}`);
        console.log(`    経過時間: ${party.hoursAgo}時間\n`);
      });
    }
    
    console.log(`【成立済みパーティ（12時間経過）】`);
    if (result.establishedParties.length === 0) {
      console.log('  対象なし');
    } else {
      result.establishedParties.forEach((party) => {
        console.log(`  - ${party.gameTitle}`);
        console.log(`    ID: ${party.id}`);
        console.log(`    作成時刻: ${party.createdAt.toISOString()}`);
        console.log(`    経過時間: ${party.hoursAgo}時間\n`);
      });
    }
    
    console.log(`\n合計: 今すぐ ${result.nowParties.length}件、成立済み ${result.establishedParties.length}件`);
  } catch (error) {
    console.error('Preview failed:', error);
    process.exit(1);
  }
}

main()
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  });

