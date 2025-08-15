#!/usr/bin/env node

/**
 * スキーマ準拠性チェックスクリプト
 * Party型のフィールド名が統一されているかをチェック
 */

const fs = require('fs');
const path = require('path');

// スキーマ定義（Party型の正しいフィールド名）
const SCHEMA_FIELDS = {
  // 正しいフィールド名
  correct: {
    playStyle: 'styleTags',
    ageStance: 'ageGroup'
  },
  // 正しいフィールド名（逆マッピング）
  reverse: {
    styleTags: 'styleTags',
    ageGroup: 'ageGroup'
  }
};

// チェック対象のファイル拡張子
const TARGET_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];

// 除外するディレクトリ
const EXCLUDE_DIRS = [
  'node_modules',
  '.git',
  '.next',
  'out',
  'dist',
  'build',
  'coverage',
  'scripts' // このスクリプト自体は除外
];

// 除外するファイル
const EXCLUDE_FILES = [
  'check-schema-compliance.js',
  'schema.ts', // スキーマ定義ファイル自体は除外
  'mockData.ts' // モックデータは除外
];

/**
 * ディレクトリを再帰的に走査
 */
function walkDir(dir, callback) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (!EXCLUDE_DIRS.includes(file)) {
        walkDir(filePath, callback);
      }
    } else if (stat.isFile()) {
      const ext = path.extname(file);
      if (TARGET_EXTENSIONS.includes(ext) && !EXCLUDE_FILES.includes(file)) {
        callback(filePath);
      }
    }
  });
}

/**
 * ファイル内の古いフィールド名を検出
 */
function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const issues = [];
    
    // 古いフィールド名を検索（Prismaのテーブル名は除外）
    Object.entries(SCHEMA_FIELDS.correct).forEach(([oldField, newField]) => {
      // Prismaのテーブル名を除外するための正規表現
      const regex = new RegExp(`\\b${oldField}\\b(?!\\s*\\.\\s*findMany|\\s*\\.\\s*upsert|\\s*\\.\\s*count)`, 'g');
      const matches = content.match(regex);
      
      if (matches) {
        issues.push({
          type: 'old_field_name',
          oldField,
          newField,
          count: matches.length,
          lines: getLineNumbers(content, oldField)
        });
      }
    });
    
    // party.playStyle や party.ageStance のような参照を検索（Prismaのテーブル名は除外）
    const partyFieldRegex = /party\.(playStyle|ageStance)\b/g;
    let match;
    const partyFieldIssues = [];
    
    while ((match = partyFieldRegex.exec(content)) !== null) {
      const field = match[1];
      const newField = SCHEMA_FIELDS.correct[field];
      partyFieldIssues.push({
        type: 'party_field_reference',
        oldField: field,
        newField,
        line: getLineNumber(content, match.index)
      });
    }
    
    if (issues.length > 0 || partyFieldIssues.length > 0) {
      return {
        file: filePath,
        issues: [...issues, ...partyFieldIssues]
      };
    }
    
    return null;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return null;
  }
}

/**
 * 文字列内の特定の単語の行番号を取得
 */
function getLineNumbers(content, word) {
  const lines = content.split('\n');
  const lineNumbers = [];
  
  lines.forEach((line, index) => {
    if (line.includes(word)) {
      lineNumbers.push(index + 1);
    }
  });
  
  return lineNumbers;
}

/**
 * 文字列内の特定の位置の行番号を取得
 */
function getLineNumber(content, position) {
  const beforePosition = content.substring(0, position);
  return beforePosition.split('\n').length;
}

/**
 * メイン処理
 */
function main() {
  console.log('🔍 スキーマ準拠性チェックを開始...\n');
  
  const projectRoot = path.resolve(__dirname, '..');
  const results = [];
  
  // srcディレクトリを走査
  const srcDir = path.join(projectRoot, 'src');
  if (fs.existsSync(srcDir)) {
    walkDir(srcDir, (filePath) => {
      const result = checkFile(filePath);
      if (result) {
        results.push(result);
      }
    });
  }
  
  // 結果を表示
  if (results.length === 0) {
    console.log('✅ すべてのファイルがスキーマに準拠しています！');
    return;
  }
  
  console.log(`❌ ${results.length}個のファイルでスキーマ違反を検出しました:\n`);
  
  results.forEach(result => {
    console.log(`📁 ${path.relative(projectRoot, result.file)}`);
    
    result.issues.forEach(issue => {
      if (issue.type === 'old_field_name') {
        console.log(`  ⚠️  "${issue.oldField}" → "${issue.newField}" (${issue.count}回)`);
        if (issue.lines.length > 0) {
          console.log(`     行: ${issue.lines.join(', ')}`);
        }
      } else if (issue.type === 'party_field_reference') {
        console.log(`  ⚠️  party.${issue.oldField} → party.${issue.newField} (行 ${issue.line})`);
      }
    });
    console.log('');
  });
  
  console.log('💡 修正が必要な箇所:');
  console.log('  - playStyle → styleTags');
  console.log('  - ageStance → ageGroup');
  console.log('  - party.playStyle → party.styleTags[0]');
  console.log('  - party.ageStance → party.ageGroup');
}

// スクリプト実行
if (require.main === module) {
  main();
}

module.exports = { checkFile, walkDir };
