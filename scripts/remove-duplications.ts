#!/usr/bin/env ts-node

import * as fs from 'fs';

/**
 * 重複コードの削除スクリプト
 */

/**
 * 重複している機能を特定
 */
function identifyDuplications() {
  console.log('🔍 重複機能の特定...');
  
  const files = [
    'src/lib/api-wrapper.ts',
    'src/lib/auto-wrapper.ts', 
    'src/lib/route-interceptor.ts'
  ];
  
  const duplications = {
    authProcessing: 0,
    maintenanceCheck: 0,
    banCheck: 0,
    adminCheck: 0
  };
  
  for (const file of files) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf-8');
      
      // 認証処理の重複
      if (content.includes('authHeader') && content.includes('Bearer')) {
        duplications.authProcessing++;
      }
      
      // メンテナンスチェックの重複
      if (content.includes('checkMaintenanceStatus')) {
        duplications.maintenanceCheck++;
      }
      
      // BANチェックの重複
      if (content.includes('accountStatus') && content.includes('banned')) {
        duplications.banCheck++;
      }
      
      // 管理者権限チェックの重複
      if (content.includes('role') && content.includes('admin')) {
        duplications.adminCheck++;
      }
    }
  }
  
  console.log('📊 重複状況:');
  console.log(`  認証処理: ${duplications.authProcessing}箇所`);
  console.log(`  メンテナンスチェック: ${duplications.maintenanceCheck}箇所`);
  console.log(`  BANチェック: ${duplications.banCheck}箇所`);
  console.log(`  管理者権限チェック: ${duplications.adminCheck}箇所`);
  
  return duplications;
}

/**
 * 統合の推奨案を表示
 */
function showIntegrationPlan() {
  console.log('\n💡 統合の推奨案:');
  console.log('1. route-interceptor.ts をコア機能として保持');
  console.log('2. auto-wrapper.ts をシンプルなラッパーとして保持');
  console.log('3. api-wrapper.ts の重複コードを削除');
  console.log('4. 後方互換性のためapi-wrapper.tsは保持');
}

/**
 * メイン処理
 */
function main() {
  console.log('🧹 重複コードの分析開始\n');
  
  // 重複の特定
  const duplications = identifyDuplications();
  
  // 統合案の表示
  showIntegrationPlan();
  
  console.log('\n🎯 次のステップ:');
  console.log('1. api-wrapper.ts の重複コードを削除');
  console.log('2. route-interceptor.ts に機能を統合');
  console.log('3. テストを実行して動作確認');
  
  console.log('\n✅ 分析完了！');
}

// スクリプト実行
if (require.main === module) {
  main();
}
