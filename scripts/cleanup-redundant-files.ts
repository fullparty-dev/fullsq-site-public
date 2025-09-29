#!/usr/bin/env ts-node

import * as fs from 'fs';
import * as path from 'path';

/**
 * 冗長なファイルのクリーンアップスクリプト
 */

const REDUNDANT_FILES = [
  'src/lib/wildcard-examples.ts',
  'src/lib/restriction-analysis.ts',
  'src/lib/route-config-examples.ts'
];

const MERGE_CANDIDATES = [
  {
    target: 'src/lib/auto-apply-examples.ts',
    sources: [
      'src/lib/api-example.ts'
    ]
  }
];

/**
 * ファイルの内容を確認
 */
function checkFileContent(filePath: string): boolean {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return content.length > 0;
  } catch (error) {
    return false;
  }
}

/**
 * 冗長ファイルを削除
 */
function removeRedundantFiles() {
  console.log('🗑️  冗長ファイルの削除開始...');
  
  for (const file of REDUNDANT_FILES) {
    if (fs.existsSync(file)) {
      try {
        fs.unlinkSync(file);
        console.log(`✅ ${file} を削除しました`);
      } catch (error) {
        console.error(`❌ ${file} の削除に失敗:`, error);
      }
    } else {
      console.log(`⏭️  ${file} は存在しません`);
    }
  }
}

/**
 * ファイルを統合
 */
function mergeFiles() {
  console.log('🔗 ファイルの統合開始...');
  
  for (const candidate of MERGE_CANDIDATES) {
    const targetPath = candidate.target;
    let targetContent = '';
    
    // ターゲットファイルの内容を読み込み
    if (fs.existsSync(targetPath)) {
      targetContent = fs.readFileSync(targetPath, 'utf-8');
    }
    
    // ソースファイルの内容を統合
    for (const source of candidate.sources) {
      if (fs.existsSync(source)) {
        const sourceContent = fs.readFileSync(source, 'utf-8');
        targetContent += `\n\n// === ${source} から統合 ===\n${sourceContent}`;
        
        // ソースファイルを削除
        fs.unlinkSync(source);
        console.log(`✅ ${source} を ${targetPath} に統合しました`);
      }
    }
    
    // 統合された内容を書き込み
    if (targetContent) {
      fs.writeFileSync(targetPath, targetContent);
      console.log(`✅ ${targetPath} を更新しました`);
    }
  }
}

/**
 * 使用状況を確認
 */
function checkUsage() {
  console.log('📊 使用状況の確認...');
  
  const files = [
    'src/lib/route-interceptor.ts',
    'src/lib/auto-wrapper.ts',
    'src/lib/api-wrapper.ts',
    'src/lib/maintenance-check.ts'
  ];
  
  for (const file of files) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf-8');
      const lines = content.split('\n').length;
      console.log(`📄 ${file}: ${lines}行`);
    }
  }
}

/**
 * メイン処理
 */
function main() {
  console.log('🧹 API制限機能のクリーンアップ開始\n');
  
  // 使用状況確認
  checkUsage();
  console.log('');
  
  // 冗長ファイル削除
  removeRedundantFiles();
  console.log('');
  
  // ファイル統合
  mergeFiles();
  console.log('');
  
  console.log('🎉 クリーンアップ完了！');
  console.log('💡 手動で確認してコミットしてください');
}

// スクリプト実行
if (require.main === module) {
  main();
}
