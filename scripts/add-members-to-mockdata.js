#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const mockDataPath = path.join(__dirname, '..', 'src', 'lib', 'mockData.ts');

// ファイルを読み込み
let content = fs.readFileSync(mockDataPath, 'utf8');

// 各パーティに参加者データを追加
// パーティごとに異なる参加者を設定
const partyMembers = {
  'party1': ['user1', 'user2'], // 2人参加
  'party2': ['user3'], // 1人参加
  'party3': ['user4', 'user5', 'user6'], // 3人参加（満員）
  'party4': ['user7'], // 1人参加
  'party5': ['user8', 'user9'], // 2人参加（満員）
  'party6': ['user10'], // 1人参加
  'party7': ['user11', 'user12'], // 2人参加
  'party8': ['user13'], // 1人参加
  'party9': ['user14', 'user15', 'user16'], // 3人参加（満員）
  'party10': ['user17'], // 1人参加
  'party11': ['user18', 'user19'], // 2人参加
  'party12': ['user20'], // 1人参加
  'party13': ['user21', 'user22'], // 2人参加
  'party14': ['user23'] // 1人参加
};

// 各パーティの最後にmembersフィールドを追加
for (const [partyId, memberIds] of Object.entries(partyMembers)) {
  const memberUsers = memberIds.map(id => `mockUsers.find(u => u.id === '${id}')`).join(', ');
  
  // パーティの最後の行（}の前）にmembersフィールドを追加
  const partyEndPattern = new RegExp(`(\\s+},?\\s*\\/\\/ ${partyId}.*?\\n)(\\s*},?\\s*\\n)`, 's');
  const replacement = `$1    members: [${memberUsers}].filter(Boolean),$2`;
  
  content = content.replace(partyEndPattern, replacement);
}

// ファイルに書き込み
fs.writeFileSync(mockDataPath, content, 'utf8');

console.log('✅ mockData.tsに参加者データを追加しました');
