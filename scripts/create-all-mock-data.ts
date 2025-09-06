/**
 * 全ゲーム用モックデータ作成スクリプト
 * 
 * 使用方法:
 * npx tsx scripts/create-all-mock-data.ts
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// メイン実行関数
async function main() {
  try {
    console.log('🚀 全ゲーム用モックデータ作成を開始します...');
    console.log('📋 作成予定:');
    console.log('   1. VALORANT (50人)');
    console.log('   2. Overwatch 2 (40人)');
    console.log('   3. Apex Legends (30人)');
    console.log('   合計: 120人のモックユーザー');
    
    // 1. VALORANT作成
    console.log('\n🎯 VALORANTモックデータ作成中...');
    await execAsync('npx tsx scripts/create-valorant-mock-data.ts');
    
    // 2. Overwatch 2作成
    console.log('\n🎮 Overwatch 2モックデータ作成中...');
    await execAsync('npx tsx scripts/create-ow2-mock-data.ts');
    
    // 3. Apex Legends作成
    console.log('\n🏆 Apex Legendsモックデータ作成中...');
    await execAsync('npx tsx scripts/create-apex-mock-data.ts');
    
    console.log('\n🎉 全ゲーム用モックデータ作成完了！');
    console.log('📊 作成されたデータ:');
    console.log('   - VALORANT: 50人 + 12パーティ');
    console.log('   - Overwatch 2: 40人 + 9パーティ');
    console.log('   - Apex Legends: 30人 + 6パーティ');
    console.log('   - 合計: 120人 + 27パーティ');
    
    console.log('\n🎯 ベータテスター向け情報:');
    console.log('   - 各ゲームの特性に合わせたパーティ構成');
    console.log('   - ロールバランスを考慮したメンバー配置');
    console.log('   - リアルな開始時間とフルパーティ設定');
    console.log('   - ゲーム固有のVCツール設定');
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  }
}

// スクリプト実行
if (require.main === module) {
  main();
}
