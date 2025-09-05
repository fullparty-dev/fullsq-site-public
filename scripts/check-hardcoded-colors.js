#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 設定
const CONFIG = {
  // 除外するディレクトリ・ファイル
  excludePaths: [
    'node_modules',
    '.next',
    '.git',
    'dist',
    'build',
    'coverage',
    'scripts',
    'public/assets/defaults', // デフォルトアイコンは意図的に色が定義されている
    '*.min.js',
    '*.min.css',
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml'
  ],
  
  // 除外するファイル拡張子
  excludeExtensions: [
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.webp',
    '.woff', '.woff2', '.ttf', '.eot',
    '.mp4', '.webm', '.ogg',
    '.zip', '.tar', '.gz', '.rar'
  ],
  
  // 検索対象のファイル拡張子
  targetExtensions: [
    '.tsx', '.ts', '.jsx', '.js', '.css', '.scss', '.sass', '.less'
  ],
  
  // 検索対象のディレクトリ
  targetDirs: [
    'src',
    'public',
    'components',
    'app'
  ]
};

// 色のパターン（検出対象）- 実際に修正が必要なもののみ
const COLOR_PATTERNS = {
  // Tailwind CSS カラークラス（実際のクラス名のみ）
  tailwind: {
    pattern: /(?:^|\s|["'`])(bg|text|border|ring|shadow|from|to|via|divide|accent|caret|decoration|outline|placeholder|ring-offset)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|100|200|300|400|500|600|700|800|900|950)(?=\s|$|["'`])/g,
    description: 'Tailwind CSS カラークラス'
  },
  
  // 16進数カラーコード（実際のコード内のみ）
  hex: {
    pattern: /(?<!["'`])(?<!\/\/\s*)(?<!\/\*\s*)(?<!<!--\s*)(?<!hsl\()#[0-9a-fA-F]{3,8}(?=\s|$|,|;|\)|})/g,
    description: '16進数カラーコード'
  },
  
  // RGB/RGBA カラー（実際のコード内のみ）
  rgb: {
    pattern: /(?<!["'`])(?<!\/\/\s*)(?<!\/\*\s*)(?<!<!--\s*)(?<!hsl\()rgba?\([^)]+\)(?=\s|$|,|;|\)|})/g,
    description: 'RGB/RGBA カラー'
  },
  
  // 名前付きカラー（実際のコード内のみ、transparentは除外）
  named: {
    pattern: /(?<!["'`])(?<!\/\/\s*)(?<!\/\*\s*)(?<!<!--\s*)(?<!hsl\()(?:^|\s|,|;|\(|{)(red|green|blue|yellow|orange|purple|pink|brown|black|white|gray|grey|cyan|magenta|currentColor)(?=\s|$|,|;|\)|})/g,
    description: '名前付きカラー'
  },
  
  // インラインスタイルの色（実際のスタイル定義のみ）
  inlineStyle: {
    pattern: /(?:color|background|border-color|fill|stroke)\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|red|green|blue|yellow|orange|purple|pink|brown|black|white|gray|grey|cyan|magenta|transparent|currentColor)(?=\s|$|;|})/g,
    description: 'インラインスタイルの色'
  },
  
  // 非推奨のCSS変数（修正が必要）
  deprecatedCssVars: {
    pattern: /var\(--(?!theme-|ui-|state-|system-|browser-|pwa-|foreground|primary|text-main|header-color|footer-color|radix-)[^)]+\)/g,
    description: '非推奨のCSS変数'
  }
};

// 除外するパターン（意図的な色定義、コメント、文字列）
const EXCLUDE_PATTERNS = [
  // 新しい命名規則のCSS変数
  /hsl\(var\(--theme-/g,      // テーマ色
  /hsl\(var\(--ui-/g,         // UI色
  /hsl\(var\(--state-/g,      // 状態色
  /hsl\(var\(--system-/g,     // システム色
  /hsl\(var\(--browser-/g,    // ブラウザ色
  /hsl\(var\(--pwa-/g,        // PWA色
  
  // 基本的なCSS変数
  /hsl\(var\(--radius\)/g,    // 半径
  /hsl\(var\(--ring\)/g,      // リング
  /hsl\(var\(--border\)/g,    // ボーダー
  /hsl\(var\(--input\)/g,     // 入力
  /hsl\(var\(--background\)/g, // 背景
  /hsl\(var\(--foreground\)/g, // 前景
  /hsl\(var\(--card\)/g,      // カード
  /hsl\(var\(--popover\)/g,   // ポップオーバー
  /hsl\(var\(--primary\)/g,   // プライマリ
  /hsl\(var\(--secondary\)/g, // セカンダリ
  /hsl\(var\(--muted\)/g,     // ミュート
  /hsl\(var\(--accent\)/g,    // アクセント
  /hsl\(var\(--destructive\)/g, // 破壊的
  
  // 状態色のバリエーション
  /hsl\(var\(--success\)/g,   // 成功
  /hsl\(var\(--warning\)/g,   // 警告
  /hsl\(var\(--error\)/g,     // エラー
  /hsl\(var\(--info\)/g,      // 情報
  
  // 古い命名規則（削除予定）
  /hsl\(var\(--gray\)/g,      // グレー
  /hsl\(var\(--pink\)/g,      // ピンク
  /hsl\(var\(--orange\)/g,    // オレンジ
  /hsl\(var\(--waiting-/g,    // 待機色
  /hsl\(var\(--rank-/g,       // ランク色
  /hsl\(var\(--chart-/g,      // チャート色
  /hsl\(var\(--alpha-/g,      // アルファ色
  /hsl\(var\(--font-/g,       // フォント色
  /hsl\(var\(--icon-/g,       // アイコン色
  /hsl\(var\(--logo-/g,       // ロゴ色
  
  // 特殊な色
  /hsl\(var\(--browser-theme\)/g, // ブラウザテーマ色
  /hsl\(var\(--pwa-background\)/g, // PWA背景色
  /hsl\(var\(--pwa-theme\)/g, // PWAテーマ色
  /hsl\(var\(--link\)/g,      // リンク色
  /hsl\(var\(--link-hover\)/g, // リンクホバー色
  
  // 状態色のバリエーション
  /hsl\(var\(--success-light\)/g, // 成功色（明）
  /hsl\(var\(--success-dark\)/g,  // 成功色（暗）
  /hsl\(var\(--warning-light\)/g, // 警告色（明）
  /hsl\(var\(--warning-dark\)/g,  // 警告色（暗）
  /hsl\(var\(--error-light\)/g,   // エラー色（明）
  /hsl\(var\(--error-dark\)/g,    // エラー色（暗）
  /hsl\(var\(--info-light\)/g,    // 情報色（明）
  /hsl\(var\(--info-dark\)/g,     // 情報色（暗）
  /hsl\(var\(--success-bg\)/g,    // 成功背景色
  /hsl\(var\(--warning-bg\)/g,    // 警告背景色
  /hsl\(var\(--error-bg\)/g,      // エラー背景色
  /hsl\(var\(--info-bg\)/g,       // 情報背景色
  /hsl\(var\(--success-border\)/g, // 成功ボーダー色
  /hsl\(var\(--warning-border\)/g, // 警告ボーダー色
  /hsl\(var\(--error-border\)/g,   // エラーボーダー色
  /hsl\(var\(--info-border\)/g,    // 情報ボーダー色
  /hsl\(var\(--system-gray-/g,    // システムグレー色
  /hsl\(var\(--header-color\)/g,   // ヘッダー色
  /hsl\(var\(--footer-color\)/g,   // フッター色
  
  // レガシー変数（後方互換性のため）
  /var\(--foreground\)/g,     // 前景色
  /var\(--primary\)/g,        // プライマリ色
  /var\(--text-main\)/g,      // メインテキスト色
  /var\(--header-color\)/g,   // ヘッダー色
  
  // コメント内の色（誤検出防止）
  /\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\//g,  // CSSコメント
  /\/\/.*$/gm,                           // 行コメント
  
  // 文字列内の色（誤検出防止）
  /"[^"]*#[0-9a-fA-F]{3,8}[^"]*"/g,     // ダブルクォート内
  /'[^']*#[0-9a-fA-F]{3,8}[^']*'/g,     // シングルクォート内
  /`[^`]*#[0-9a-fA-F]{3,8}[^`]*`/g,    // バッククォート内
];

// ファイルが除外対象かチェック
function shouldExcludeFile(filePath) {
  const relativePath = path.relative(process.cwd(), filePath);
  
  // 除外パスチェック
  for (const excludePath of CONFIG.excludePaths) {
    if (relativePath.includes(excludePath)) {
      return true;
    }
  }
  
  // 除外拡張子チェック
  const ext = path.extname(filePath);
  if (CONFIG.excludeExtensions.includes(ext)) {
    return true;
  }
  
  // 対象拡張子チェック
  if (!CONFIG.targetExtensions.includes(ext)) {
    return false; // 対象外の拡張子でもチェック対象とする
  }
  
  return false;
}

// ファイル内のハードコードされた色を検出
function detectHardcodedColors(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const results = [];
    
    for (const [type, config] of Object.entries(COLOR_PATTERNS)) {
      const matches = content.match(config.pattern);
      if (matches) {
        // 除外パターンをチェック
        const filteredMatches = matches.filter(match => {
          return !EXCLUDE_PATTERNS.some(excludePattern => 
            excludePattern.test(match)
          );
        });
        
        if (filteredMatches.length > 0) {
          results.push({
            type,
            description: config.description,
            matches: [...new Set(filteredMatches)], // 重複を除去
            count: filteredMatches.length
          });
        }
      }
    }
    
    return results;
  } catch (error) {
    console.error(`ファイル読み込みエラー: ${filePath}`, error.message);
    return [];
  }
}

// ディレクトリを再帰的に走査
function scanDirectory(dirPath) {
  const results = [];
  
  try {
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!shouldExcludeFile(fullPath)) {
          results.push(...scanDirectory(fullPath));
        }
      } else if (stat.isFile()) {
        if (!shouldExcludeFile(fullPath)) {
          const colorResults = detectHardcodedColors(fullPath);
          if (colorResults.length > 0) {
            results.push({
              file: fullPath,
              results: colorResults
            });
          }
        }
      }
    }
  } catch (error) {
    console.error(`ディレクトリ読み込みエラー: ${dirPath}`, error.message);
  }
  
  return results;
}

// 結果を整形して表示
function displayResults(results) {
  if (results.length === 0) {
    console.log('🎉 ハードコードされた色は見つかりませんでした！');
    return;
  }
  
  console.log('\n🔍 ハードコードされた色の検出結果:\n');
  
  let totalIssues = 0;
  
  for (const fileResult of results) {
    const relativePath = path.relative(process.cwd(), fileResult.file);
    console.log(`📁 ${relativePath}`);
    
    for (const result of fileResult.results) {
      console.log(`  🎨 ${result.description}: ${result.count}件`);
      console.log(`     ${result.matches.join(', ')}`);
      totalIssues += result.count;
    }
    console.log('');
  }
  
  console.log(`📊 総計: ${totalIssues}件のハードコードされた色が見つかりました`);
  
  // 推奨事項
  console.log('\n💡 推奨事項:');
  console.log('  1. 検出された色を globals.css のCSS変数に移行');
  console.log('  2. 適切な命名規則（theme-, ui-, state-, system-プレフィックス）を使用');
  console.log('  3. コンポーネントで hsl(var(--変数名)) を使用');
}

// メイン実行
function main() {
  console.log('🔍 ハードコードされた色の検出を開始...\n');
  
  const startTime = Date.now();
  const results = [];
  
  // 対象ディレクトリを走査
  for (const targetDir of CONFIG.targetDirs) {
    if (fs.existsSync(targetDir)) {
      console.log(`📂 ${targetDir} を走査中...`);
      results.push(...scanDirectory(targetDir));
    }
  }
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  console.log(`\n⏱️  検索完了 (${duration}ms)`);
  
  // 結果表示
  displayResults(results);
  
  // 終了コード
  process.exit(results.length > 0 ? 1 : 0);
}

// スクリプト実行
if (require.main === module) {
  main();
}

module.exports = {
  detectHardcodedColors,
  scanDirectory,
  shouldExcludeFile
};
