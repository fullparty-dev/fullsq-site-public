#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const mockDataPath = path.join(__dirname, '..', 'src', 'lib', 'mockData.ts');

// ファイルを読み込み
let content = fs.readFileSync(mockDataPath, 'utf8');

// 安全な置換パターン（行単位で処理）
const lines = content.split('\n');
const newLines = [];

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  
  // memberIdsフィールドを削除
  if (line.trim().startsWith('memberIds:')) {
    continue; // この行をスキップ
  }
  
  // playStyleをstyleTagsに変更
  if (line.includes('playStyle:')) {
    line = line.replace(/playStyle:\s*'([^']*)'/g, "styleTags: ['$1']");
  }
  
  // ageStanceをageGroupに変更
  if (line.includes('ageStance:')) {
    line = line.replace(/ageStance:\s*'([^']*)'/g, "ageGroup: '$1'");
  }
  
  newLines.push(line);
}

// ファイルに書き込み
fs.writeFileSync(mockDataPath, newLines.join('\n'), 'utf8');

console.log('✅ mockData.tsのフィールド名を安全に更新しました');
