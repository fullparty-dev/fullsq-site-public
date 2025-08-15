#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const mockDataPath = path.join(__dirname, '..', 'src', 'lib', 'mockData.ts');

// ファイルを読み込み
let content = fs.readFileSync(mockDataPath, 'utf8');

// より安全な置換パターン
const replacements = [
  // memberIdsフィールドを削除（行全体を削除）
  { from: /^\s*memberIds:\s*\[[^\]]*\],?\s*$/gm, to: '' },
  
  // playStyleをstyleTagsに変更（より具体的なパターン）
  { from: /(\s+)playStyle:\s*'([^']*)'/g, to: '$1styleTags: [\'$2\']' },
  
  // ageStanceをageGroupに変更（より具体的なパターン）
  { from: /(\s+)ageStance:\s*'([^']*)'/g, to: '$1ageGroup: \'$2\'' }
];

// 置換を実行
replacements.forEach(({ from, to }) => {
  content = content.replace(from, to);
});

// 空行を削除
content = content.replace(/\n\s*\n\s*\n/g, '\n\n');

// ファイルに書き込み
fs.writeFileSync(mockDataPath, content, 'utf8');

console.log('✅ mockData.tsのフィールド名を更新しました');
