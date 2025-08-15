#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const mockDataPath = path.join(__dirname, '..', 'src', 'lib', 'mockData.ts');

// ファイルを読み込み
let content = fs.readFileSync(mockDataPath, 'utf8');

// 置換パターン
const replacements = [
  // memberIdsフィールドを削除
  { from: /,\s*memberIds:\s*\[[^\]]*\],?\s*/g, to: '' },
  
  // playStyleをstyleTagsに変更
  { from: /playStyle:\s*'([^']*)'/g, to: "styleTags: ['$1']" },
  
  // ageStanceをageGroupに変更
  { from: /ageStance:\s*'([^']*)'/g, to: "ageGroup: '$1'" }
];

// 置換を実行
replacements.forEach(({ from, to }) => {
  content = content.replace(from, to);
});

// ファイルに書き込み
fs.writeFileSync(mockDataPath, content, 'utf8');

console.log('✅ mockData.tsのフィールド名を更新しました');
