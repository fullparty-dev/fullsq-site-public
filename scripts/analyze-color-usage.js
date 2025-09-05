#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 設定
const CONFIG = {
  excludePaths: [
    'node_modules',
    '.next',
    '.git',
    'dist',
    'build',
    'coverage',
    'scripts'
  ],
  
  targetExtensions: ['.tsx', '.ts', '.jsx', '.js', '.css'],
  targetDirs: ['src', 'app', 'components']
};

// 色の使用パターンを検出
function detectColorUsage(content, filePath) {
  const results = {
    cssVars: [],
    hslVars: [],
    tailwindColors: []
  };
  
  // CSS変数の使用を検出
  const cssVarPattern = /var\(--([^)]+)\)/g;
  let match;
  while ((match = cssVarPattern.exec(content)) !== null) {
    results.cssVars.push(match[1]);
  }
  
  // hsl(var(--変数名))の使用を検出
  const hslVarPattern = /hsl\(var\(--([^)]+)\)\)/g;
  while ((match = hslVarPattern.exec(content)) !== null) {
    results.hslVars.push(match[1]);
  }
  
  // Tailwindカラークラスの使用を検出
  const tailwindPattern = /(bg|text|border|ring|shadow|from|to|via|divide|accent|caret|decoration|outline|placeholder|ring-offset)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|100|200|300|400|500|600|700|800|900|950)/g;
  while ((match = tailwindPattern.exec(content)) !== null) {
    results.tailwindColors.push(`${match[1]}-${match[2]}-${match[3]}`);
  }
  
  return results;
}

// ファイルを再帰的に走査
function scanDirectory(dirPath) {
  const results = [];
  
  try {
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!CONFIG.excludePaths.some(excludePath => fullPath.includes(excludePath))) {
          results.push(...scanDirectory(fullPath));
        }
      } else if (stat.isFile()) {
        const ext = path.extname(fullPath);
        if (CONFIG.targetExtensions.includes(ext)) {
          try {
            const content = fs.readFileSync(fullPath, 'utf8');
            const colorUsage = detectColorUsage(content, fullPath);
            if (colorUsage.cssVars.length > 0 || colorUsage.hslVars.length > 0 || colorUsage.tailwindColors.length > 0) {
              results.push({
                file: fullPath,
                usage: colorUsage
              });
            }
          } catch (error) {
            console.error(`ファイル読み込みエラー: ${fullPath}`, error.message);
          }
        }
      }
    }
  } catch (error) {
    console.error(`ディレクトリ読み込みエラー: ${dirPath}`, error.message);
  }
  
  return results;
}

// 結果を分析
function analyzeResults(results) {
  const colorUsage = {};
  const fileUsage = {};
  
  // 各色の使用回数と使用ファイルを集計
  for (const fileResult of results) {
    const relativePath = path.relative(process.cwd(), fileResult.file);
    
    // CSS変数の使用を集計
    for (const cssVar of fileResult.usage.cssVars) {
      if (!colorUsage[cssVar]) {
        colorUsage[cssVar] = { count: 0, files: [] };
      }
      colorUsage[cssVar].count++;
      if (!colorUsage[cssVar].files.includes(relativePath)) {
        colorUsage[cssVar].files.push(relativePath);
      }
    }
    
    // hsl(var(--変数名))の使用を集計
    for (const hslVar of fileResult.usage.hslVars) {
      if (!colorUsage[hslVar]) {
        colorUsage[hslVar] = { count: 0, files: [] };
      }
      colorUsage[hslVar].count++;
      if (!colorUsage[hslVar].files.includes(relativePath)) {
        colorUsage[hslVar].files.push(relativePath);
      }
    }
    
    // Tailwindカラーの使用を集計
    for (const tailwindColor of fileResult.usage.tailwindColors) {
      if (!colorUsage[tailwindColor]) {
        colorUsage[tailwindColor] = { count: 0, files: [] };
      }
      colorUsage[tailwindColor].count++;
      if (!colorUsage[tailwindColor].files.includes(relativePath)) {
        colorUsage[tailwindColor].files.push(relativePath);
      }
    }
    
    // ファイルごとの使用状況
    fileUsage[relativePath] = {
      cssVars: fileResult.usage.cssVars.length,
      hslVars: fileResult.usage.hslVars.length,
      tailwindColors: fileResult.usage.tailwindColors.length
    };
  }
  
  return { colorUsage, fileUsage };
}

// 結果を表示
function displayResults(analysis) {
  const { colorUsage, fileUsage } = analysis;
  
  console.log('🎨 色の使用頻度調査結果\n');
  
  // 色の使用頻度順にソート
  const sortedColors = Object.entries(colorUsage)
    .sort(([, a], [, b]) => b.count - a.count);
  
  console.log('📊 色の使用頻度ランキング:');
  console.log('=' .repeat(60));
  
  for (const [colorName, usage] of sortedColors) {
    console.log(`${colorName.padEnd(30)} ${usage.count.toString().padStart(3)}回使用 (${usage.files.length}ファイル)`);
  }
  
  console.log('\n📁 ファイル別の色使用状況:');
  console.log('=' .repeat(60));
  
  const sortedFiles = Object.entries(fileUsage)
    .sort(([, a], [, b]) => (b.cssVars + b.hslVars + b.tailwindColors) - (a.cssVars + a.hslVars + a.tailwindColors));
  
  for (const [filePath, usage] of sortedFiles) {
    const totalUsage = usage.cssVars + usage.hslVars + usage.tailwindColors;
    if (totalUsage > 0) {
      console.log(`${filePath.padEnd(50)} CSS:${usage.cssVars} HSL:${usage.hslVars} Tailwind:${usage.tailwindColors}`);
    }
  }
  
  // 集約の提案
  console.log('\n💡 集約の提案:');
  console.log('=' .repeat(60));
  
  const highUsageColors = sortedColors.filter(([, usage]) => usage.count >= 5);
  const mediumUsageColors = sortedColors.filter(([, usage]) => usage.count >= 2 && usage.count < 5);
  const lowUsageColors = sortedColors.filter(([, usage]) => usage.count === 1);
  
  console.log(`高使用頻度 (5回以上): ${highUsageColors.length}色`);
  console.log(`中使用頻度 (2-4回): ${mediumUsageColors.length}色`);
  console.log(`低使用頻度 (1回のみ): ${lowUsageColors.length}色`);
  
  if (lowUsageColors.length > 0) {
    console.log('\n🔍 削除候補の色:');
    lowUsageColors.forEach(([colorName, usage]) => {
      console.log(`  ${colorName} (${usage.files.join(', ')})`);
    });
  }
  
  console.log(`\n📈 現在の総色数: ${sortedColors.length}色`);
  console.log(`🎯 推奨色数: 15-20色`);
  console.log(`💪 削減可能数: ${Math.max(0, sortedColors.length - 20)}色`);
}

// メイン実行
function main() {
  console.log('🔍 色の使用頻度調査を開始...\n');
  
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
  
  console.log(`\n⏱️  調査完了 (${duration}ms)`);
  console.log(`📁 調査対象ファイル数: ${results.length}件`);
  
  // 結果分析と表示
  const analysis = analyzeResults(results);
  displayResults(analysis);
}

// スクリプト実行
if (require.main === module) {
  main();
}

module.exports = {
  detectColorUsage,
  scanDirectory,
  analyzeResults
};
