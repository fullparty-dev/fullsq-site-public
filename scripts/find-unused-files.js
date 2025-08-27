const fs = require('fs');
const path = require('path');
const glob = require('glob');

// プロジェクトルート
const projectRoot = process.cwd();

// 検索対象のディレクトリ
const searchDirs = [
  'src/**/*.{ts,tsx,js,jsx}',
  'public/**/*',
  'scripts/**/*.js'
];

// 除外するディレクトリ
const excludeDirs = [
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
  '.git'
];

// 除外するファイル
const excludeFiles = [
  'next-env.d.ts',
  '*.d.ts',
  '*.config.*',
  '*.config.js',
  '*.config.mjs',
  '*.config.ts'
];

async function findUnusedFiles() {
  console.log('🔍 未使用ファイルを検索中...\n');

  // すべてのファイルを取得
  const allFiles = [];
  for (const pattern of searchDirs) {
    const files = glob.sync(pattern, {
      cwd: projectRoot,
      ignore: excludeDirs.map(dir => `**/${dir}/**`),
      absolute: true
    });
    allFiles.push(...files);
  }

  // 除外ファイルをフィルタリング
  const filteredFiles = allFiles.filter(file => {
    const fileName = path.basename(file);
    return !excludeFiles.some(pattern => {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace('*', '.*'));
        return regex.test(fileName);
      }
      return fileName === pattern;
    });
  });

  // ファイルの使用状況をチェック
  const unusedFiles = [];
  const usedFiles = new Set();

  for (const file of filteredFiles) {
    const relativePath = path.relative(projectRoot, file);
    const fileName = path.basename(file, path.extname(file));
    
    // ファイルが他のファイルで参照されているかチェック
    let isUsed = false;
    
    for (const checkFile of filteredFiles) {
      if (checkFile === file) continue;
      
      try {
        const content = fs.readFileSync(checkFile, 'utf8');
        
        // インポート文で参照されているかチェック
        const importPatterns = [
          `from ['"]${relativePath.replace(/\.(ts|tsx|js|jsx)$/, '')}['"]`,
          `import ['"]${relativePath.replace(/\.(ts|tsx|js|jsx)$/, '')}['"]`,
          `require\\(['"]${relativePath.replace(/\.(ts|tsx|js|jsx)$/, '')}['"]\\)`,
          `['"]${fileName}['"]`,
          `/${fileName}/`,
          `/${fileName}\\.`
        ];
        
        if (importPatterns.some(pattern => {
          const regex = new RegExp(pattern, 'i');
          return regex.test(content);
        })) {
          isUsed = true;
          usedFiles.add(relativePath);
          break;
        }
      } catch (error) {
        // ファイル読み込みエラーは無視
      }
    }
    
    if (!isUsed) {
      unusedFiles.push(relativePath);
    }
  }

  // 結果を表示
  console.log(`📊 検索結果:`);
  console.log(`   - 総ファイル数: ${filteredFiles.length}`);
  console.log(`   - 使用中ファイル数: ${usedFiles.size}`);
  console.log(`   - 未使用ファイル数: ${unusedFiles.length}\n`);

  if (unusedFiles.length > 0) {
    console.log('🗑️ 未使用ファイル:');
    unusedFiles.forEach(file => {
      console.log(`   - ${file}`);
    });
    console.log('\n💡 これらのファイルは削除を検討してください。');
  } else {
    console.log('✅ 未使用ファイルは見つかりませんでした。');
  }

  // 使用されていない可能性のあるコンポーネントを特別にチェック
  console.log('\n🔍 コンポーネントファイルの詳細チェック...');
  const componentFiles = filteredFiles.filter(file => 
    file.includes('/components/') && 
    (file.endsWith('.tsx') || file.endsWith('.jsx'))
  );

  const unusedComponents = [];
  for (const componentFile of componentFiles) {
    const relativePath = path.relative(projectRoot, componentFile);
    const componentName = path.basename(componentFile, path.extname(componentFile));
    
    let isComponentUsed = false;
    
    for (const checkFile of filteredFiles) {
      if (checkFile === componentFile) continue;
      
      try {
        const content = fs.readFileSync(checkFile, 'utf8');
        
        // JSXでコンポーネントが使用されているかチェック
        const jsxPatterns = [
          `<${componentName}`,
          `<${componentName} `,
          `</${componentName}>`,
          `import.*${componentName}.*from`,
          `import.*{.*${componentName}.*}.*from`
        ];
        
        if (jsxPatterns.some(pattern => {
          const regex = new RegExp(pattern, 'i');
          return regex.test(content);
        })) {
          isComponentUsed = true;
          break;
        }
      } catch (error) {
        // ファイル読み込みエラーは無視
      }
    }
    
    if (!isComponentUsed) {
      unusedComponents.push(relativePath);
    }
  }

  if (unusedComponents.length > 0) {
    console.log('\n🎭 未使用のコンポーネント:');
    unusedComponents.forEach(component => {
      console.log(`   - ${component}`);
    });
  }
}

// スクリプト実行
findUnusedFiles().catch(console.error);
