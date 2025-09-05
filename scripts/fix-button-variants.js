#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 修正対象のファイルパターン
const targetFiles = [
  'src/components/game/PartyCard.tsx',
  'src/components/profile/ProfileLayout.tsx',
  'src/components/ui/notification-bell.tsx',
  'src/components/ui/development-card.tsx',
  'src/components/ui/create-party-button.tsx',
  'src/components/home/ParticipatingTab.tsx',
  'src/app/admin/users/page.tsx'
];

// 修正ルール
const replacements = [
  // Button variant="outline" を variant="default" に変更
  {
    pattern: /variant="outline"/g,
    replacement: 'variant="default"'
  },
  // Badge variant="outline" はそのまま（Badgeは別の意味）
  // カスタムクラスでoutlineスタイルを上書きしている場合は削除
  {
    pattern: /className="[^"]*border[^"]*hover:bg-accent[^"]*"/g,
    replacement: (match) => {
      // border関連のクラスを削除し、hover:bg-accentも削除
      return match
        .replace(/border[^"\s]*/g, '')
        .replace(/hover:bg-accent/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }
  }
];

function fixFile(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.log(`⚠️  ファイルが見つかりません: ${filePath}`);
      return;
    }

    let content = fs.readFileSync(fullPath, 'utf8');
    let modified = false;

    // 各置換ルールを適用
    replacements.forEach(({ pattern, replacement }) => {
      const newContent = content.replace(pattern, replacement);
      if (newContent !== content) {
        content = newContent;
        modified = true;
      }
    });

    if (modified) {
      fs.writeFileSync(fullPath, content, 'utf8');
      console.log(`✅ 修正完了: ${filePath}`);
    } else {
      console.log(`⏭️  変更なし: ${filePath}`);
    }
  } catch (error) {
    console.error(`❌ エラー: ${filePath}`, error.message);
  }
}

function main() {
  console.log('🚀 ボタンバリアント一括修正スクリプト開始');
  console.log('=====================================');

  targetFiles.forEach(fixFile);

  console.log('=====================================');
  console.log('✨ 一括修正完了！');
  console.log('');
  console.log('📝 修正内容:');
  console.log('  - variant="outline" → variant="default"');
  console.log('  - カスタムクラスの整理');
  console.log('');
  console.log('🔍 確認方法:');
  console.log('  npm run build');
}

main();
