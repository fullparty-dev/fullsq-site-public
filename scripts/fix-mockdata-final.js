#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const mockDataPath = path.join(__dirname, '..', 'src', 'lib', 'mockData.ts');

// ファイルを読み込み
let content = fs.readFileSync(mockDataPath, 'utf8');

// 残りのmemberIdsフィールドを削除
content = content.replace(/^\s*memberIds:\s*\[[^\]]*\],?\s*$/gm, '');

// rankRangeフィールドが不足している箇所に追加
content = content.replace(
  /(\s+acceptedDevices:\s*\[[^\]]*\],\s*)(vcTool:)/g,
  '$1rankRange: [],\n$2'
);

// 空行を削除
content = content.replace(/\n\s*\n\s*\n/g, '\n\n');

// ファイルに書き込み
fs.writeFileSync(mockDataPath, content, 'utf8');

console.log('✅ mockData.tsの最終修正を完了しました');
