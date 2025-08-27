const fs = require('fs');
const path = require('path');
const glob = require('glob');

// プロジェクトルート
const projectRoot = process.cwd();

// 検索対象のファイル
const searchPattern = 'src/**/*.{ts,tsx,js,jsx}';

// 除外するディレクトリ
const excludeDirs = [
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
  '.git'
];

// 意味の重複や矛盾を検出するパターン
const semanticPatterns = {
  // 重複する機能名
  duplicateFunctionNames: [],
  
  // 類似する関数名
  similarFunctionNames: [],
  
  // 矛盾する設定値
  conflictingSettings: [],
  
  // 重複する定数定義
  duplicateConstants: [],
  
  // 類似するコンポーネント
  similarComponents: [],
  
  // 矛盾するAPIエンドポイント
  conflictingAPIs: [],
  
  // 重複するバリデーション
  duplicateValidations: [],
  
  // 矛盾する型定義
  conflictingTypes: [],
  
  // 重複するルーティング
  duplicateRoutes: [],
  
  // 類似するファイル名
  similarFileNames: []
};

async function checkSemanticIssues() {
  console.log('🔍 意味の重複・矛盾チェックを開始...\n');

  // すべてのファイルを取得
  const files = glob.sync(searchPattern, {
    cwd: projectRoot,
    ignore: excludeDirs.map(dir => `**/${dir}/**`),
    absolute: true
  });

  console.log(`📁 検索対象ファイル数: ${files.length}\n`);

  // 1. 関数名の重複・類似性チェック
  await checkFunctionDuplicates(files);
  
  // 2. 定数の重複チェック
  await checkConstantDuplicates(files);
  
  // 3. コンポーネントの類似性チェック
  await checkComponentSimilarities(files);
  
  // 4. APIエンドポイントの矛盾チェック
  await checkAPIConflicts(files);
  
  // 5. 型定義の矛盾チェック
  await checkTypeConflicts(files);
  
  // 6. ルーティングの重複チェック
  await checkRouteDuplicates(files);
  
  // 7. ファイル名の類似性チェック
  await checkFileNameSimilarities(files);
  
  // 8. 設定値の矛盾チェック
  await checkSettingConflicts(files);
  
  // 結果を表示
  displayResults();
}

async function checkFunctionDuplicates(files) {
  console.log('🔍 関数名の重複・類似性をチェック中...');
  
  const functionNames = new Map(); // 関数名 -> [ファイル, 行番号]
  const similarFunctions = new Map(); // 類似関数グループ
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    try {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      
      // 関数定義を検索
      const functionPatterns = [
        /function\s+(\w+)\s*\(/g,
        /const\s+(\w+)\s*=\s*\(/g,
        /const\s+(\w+)\s*=\s*function/g,
        /export\s+(?:default\s+)?function\s+(\w+)/g,
        /export\s+const\s+(\w+)\s*=/g
      ];
      
      lines.forEach((line, index) => {
        functionPatterns.forEach(pattern => {
          const matches = line.match(pattern);
          if (matches) {
            const functionName = matches[1];
            
            if (functionNames.has(functionName)) {
              const existing = functionNames.get(functionName);
              existing.push({ file: relativePath, line: index + 1 });
            } else {
              functionNames.set(functionName, [{ file: relativePath, line: index + 1 }]);
            }
          }
        });
      });
      
      // 類似する関数名を検索
      const functionNamesList = Array.from(functionNames.keys());
      for (let i = 0; i < functionNamesList.length; i++) {
        for (let j = i + 1; j < functionNamesList.length; j++) {
          const name1 = functionNamesList[i];
          const name2 = functionNamesList[j];
          
          if (isSimilarName(name1, name2)) {
            const key = [name1, name2].sort().join(' vs ');
            if (!similarFunctions.has(key)) {
              similarFunctions.set(key, [name1, name2]);
            }
          }
        }
      }
      
    } catch (error) {
      console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
    }
  }
  
  // 重複する関数名を記録
  functionNames.forEach((locations, functionName) => {
    if (locations.length > 1) {
      semanticPatterns.duplicateFunctionNames.push({
        name: functionName,
        locations: locations
      });
    }
  });
  
  // 類似する関数名を記録
  similarFunctions.forEach((names, key) => {
    semanticPatterns.similarFunctionNames.push({
      names: names,
      key: key
    });
  });
  
  console.log(`   - 重複関数名: ${semanticPatterns.duplicateFunctionNames.length} 件`);
  console.log(`   - 類似関数名: ${semanticPatterns.similarFunctionNames.length} 件`);
}

async function checkConstantDuplicates(files) {
  console.log('🔍 定数の重複をチェック中...');
  
  const constants = new Map(); // 定数名 -> [ファイル, 行番号, 値]
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    try {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      
      // 定数定義を検索
      const constantPatterns = [
        /const\s+(\w+)\s*=\s*['"`]([^'"`]+)['"`]/g,
        /export\s+const\s+(\w+)\s*=\s*['"`]([^'"`]+)['"`]/g
      ];
      
      lines.forEach((line, index) => {
        constantPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(line)) !== null) {
            const constantName = match[1];
            const constantValue = match[2];
            
            if (constants.has(constantName)) {
              const existing = constants.get(constantName);
              existing.push({ file: relativePath, line: index + 1, value: constantValue });
            } else {
              constants.set(constantName, [{ file: relativePath, line: index + 1, value: constantValue }]);
            }
          }
        });
      });
      
    } catch (error) {
      console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
    }
  }
  
  // 重複する定数を記録
  constants.forEach((locations, constantName) => {
    if (locations.length > 1) {
      const values = [...new Set(locations.map(l => l.value))];
      if (values.length > 1) {
        semanticPatterns.duplicateConstants.push({
          name: constantName,
          locations: locations,
          differentValues: values
        });
      }
    }
  });
  
  console.log(`   - 重複定数: ${semanticPatterns.duplicateConstants.length} 件`);
}

async function checkComponentSimilarities(files) {
  console.log('🔍 コンポーネントの類似性をチェック中...');
  
  const components = new Map(); // コンポーネント名 -> [ファイル, 内容]
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    if (relativePath.includes('/components/') && (file.endsWith('.tsx') || file.endsWith('.jsx'))) {
      try {
        const content = fs.readFileSync(file, 'utf8');
        const componentName = path.basename(file, path.extname(file));
        
        // コンポーネントの内容を簡略化（コメントと空白を除去）
        const simplifiedContent = content
          .replace(/\/\*[\s\S]*?\*\//g, '') // ブロックコメント
          .replace(/\/\/.*$/gm, '') // 行コメント
          .replace(/\s+/g, ' ') // 空白を正規化
          .trim();
        
        if (components.has(componentName)) {
          const existing = components.get(componentName);
          existing.push({ file: relativePath, content: simplifiedContent });
        } else {
          components.set(componentName, [{ file: relativePath, content: simplifiedContent }]);
        }
        
      } catch (error) {
        console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
      }
    }
  }
  
  // 類似するコンポーネントを検出
  const componentNames = Array.from(components.keys());
  for (let i = 0; i < componentNames.length; i++) {
    for (let j = i + 1; j < componentNames.length; j++) {
      const name1 = componentNames[i];
      const name2 = componentNames[j];
      
      if (isSimilarName(name1, name2)) {
        const comp1 = components.get(name1)[0];
        const comp2 = components.get(name2)[0];
        
        // 内容の類似性をチェック（簡易版）
        const similarity = calculateSimilarity(comp1.content, comp2.content);
        if (similarity > 0.7) { // 70%以上類似
          semanticPatterns.similarComponents.push({
            name1: name1,
            name2: name2,
            file1: comp1.file,
            file2: comp2.file,
            similarity: similarity
          });
        }
      }
    }
  }
  
  console.log(`   - 類似コンポーネント: ${semanticPatterns.similarComponents.length} 件`);
}

async function checkAPIConflicts(files) {
  console.log('🔍 APIエンドポイントの矛盾をチェック中...');
  
  const apiEndpoints = new Map(); // パス -> [ファイル, メソッド]
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    if (relativePath.includes('/api/') && file.endsWith('route.ts')) {
      try {
        const content = fs.readFileSync(file, 'utf8');
        
        // HTTPメソッドを検索
        const methodPatterns = [
          /export\s+async\s+function\s+(GET|POST|PUT|DELETE|PATCH)/g,
          /export\s+const\s+(GET|POST|PUT|DELETE|PATCH)/g
        ];
        
        const methods = [];
        methodPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            methods.push(match[1]);
          }
        });
        
        // APIパスを構築
        const apiPath = relativePath
          .replace('src/app/api/', '')
          .replace('/route.ts', '')
          .replace(/\[([^\]]+)\]/g, ':$1'); // 動的パラメータ
        
        if (apiEndpoints.has(apiPath)) {
          const existing = apiEndpoints.get(apiPath);
          existing.push({ file: relativePath, methods: methods });
        } else {
          apiEndpoints.set(apiPath, [{ file: relativePath, methods: methods }]);
        }
        
      } catch (error) {
        console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
      }
    }
  }
  
  // 矛盾するAPIエンドポイントを検出
  apiEndpoints.forEach((endpoints, path) => {
    if (endpoints.length > 1) {
      const allMethods = endpoints.flatMap(e => e.methods);
      const uniqueMethods = [...new Set(allMethods)];
      
      if (uniqueMethods.length !== allMethods.length) {
        semanticPatterns.conflictingAPIs.push({
          path: path,
          endpoints: endpoints,
          duplicateMethods: allMethods.filter((method, index) => allMethods.indexOf(method) !== index)
        });
      }
    }
  });
  
  console.log(`   - 矛盾するAPI: ${semanticPatterns.conflictingAPIs.length} 件`);
}

async function checkTypeConflicts(files) {
  console.log('🔍 型定義の矛盾をチェック中...');
  
  const typeDefinitions = new Map(); // 型名 -> [ファイル, 定義]
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    try {
      const content = fs.readFileSync(file, 'utf8');
      
      // 型定義を検索
      const typePatterns = [
        /type\s+(\w+)\s*=/g,
        /interface\s+(\w+)\s*{/g,
        /export\s+type\s+(\w+)\s*=/g,
        /export\s+interface\s+(\w+)\s*{/g
      ];
      
      typePatterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          const typeName = match[1];
          
          if (typeDefinitions.has(typeName)) {
            const existing = typeDefinitions.get(typeName);
            existing.push({ file: relativePath, definition: match[0] });
          } else {
            typeDefinitions.set(typeName, [{ file: relativePath, definition: match[0] }]);
          }
        }
      });
      
    } catch (error) {
      console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
    }
  }
  
  // 重複する型定義を記録
  typeDefinitions.forEach((definitions, typeName) => {
    if (definitions.length > 1) {
      semanticPatterns.conflictingTypes.push({
        name: typeName,
        definitions: definitions
      });
    }
  });
  
  console.log(`   - 矛盾する型定義: ${semanticPatterns.conflictingTypes.length} 件`);
}

async function checkRouteDuplicates(files) {
  console.log('🔍 ルーティングの重複をチェック中...');
  
  const routes = new Map(); // ルートパス -> [ファイル]
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    if (relativePath.includes('/app/') && (file.endsWith('page.tsx') || file.endsWith('page.ts'))) {
      // ルートパスを構築
      const routePath = relativePath
        .replace('src/app/', '')
        .replace('/page.tsx', '')
        .replace('/page.ts', '')
        .replace(/\[([^\]]+)\]/g, ':$1'); // 動的パラメータ
      
      if (routes.has(routePath)) {
        const existing = routes.get(routePath);
        existing.push(relativePath);
      } else {
        routes.set(routePath, [relativePath]);
      }
    }
  }
  
  // 重複するルートを記録
  routes.forEach((files, routePath) => {
    if (files.length > 1) {
      semanticPatterns.duplicateRoutes.push({
        path: routePath,
        files: files
      });
    }
  });
  
  console.log(`   - 重複ルート: ${semanticPatterns.duplicateRoutes.length} 件`);
}

async function checkFileNameSimilarities(files) {
  console.log('🔍 ファイル名の類似性をチェック中...');
  
  const fileNames = files.map(file => path.basename(file, path.extname(file)));
  const similarFiles = [];
  
  for (let i = 0; i < fileNames.length; i++) {
    for (let j = i + 1; j < fileNames.length; j++) {
      const name1 = fileNames[i];
      const name2 = fileNames[j];
      
      if (isSimilarName(name1, name2)) {
        similarFiles.push({
          name1: name1,
          name2: name2,
          similarity: calculateNameSimilarity(name1, name2)
        });
      }
    }
  }
  
  semanticPatterns.similarFileNames = similarFiles;
  console.log(`   - 類似ファイル名: ${semanticPatterns.similarFileNames.length} 件`);
}

async function checkSettingConflicts(files) {
  console.log('🔍 設定値の矛盾をチェック中...');
  
  const settings = new Map(); // 設定名 -> [ファイル, 値]
  
  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    try {
      const content = fs.readFileSync(file, 'utf8');
      
      // 設定値を検索
      const settingPatterns = [
        /process\.env\.(\w+)/g,
        /NEXT_PUBLIC_(\w+)/g,
        /const\s+(\w+)\s*=\s*process\.env\.(\w+)/g
      ];
      
      settingPatterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          const settingName = match[1] || match[2];
          
          if (settings.has(settingName)) {
            const existing = settings.get(settingName);
            existing.push({ file: relativePath, value: match[0] });
          } else {
            settings.set(settingName, [{ file: relativePath, value: match[0] }]);
          }
        }
      });
      
    } catch (error) {
      console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
    }
  }
  
  // 矛盾する設定を記録
  settings.forEach((locations, settingName) => {
    if (locations.length > 1) {
      const values = [...new Set(locations.map(l => l.value))];
      if (values.length > 1) {
        semanticPatterns.conflictingSettings.push({
          name: settingName,
          locations: locations,
          differentValues: values
        });
      }
    }
  });
  
  console.log(`   - 矛盾する設定: ${semanticPatterns.conflictingSettings.length} 件`);
}

function displayResults() {
  console.log('\n📊 意味の重複・矛盾チェック結果:\n');
  
  let totalIssues = 0;
  
  Object.entries(semanticPatterns).forEach(([category, issues]) => {
    if (issues.length > 0) {
      console.log(`🔍 ${getCategoryName(category)}: ${issues.length} 件`);
      totalIssues += issues.length;
      
      // 最初の3件を表示
      issues.slice(0, 3).forEach(issue => {
        if (category === 'duplicateFunctionNames') {
          console.log(`   - ${issue.name}: ${issue.locations.length}箇所で定義`);
        } else if (category === 'similarFunctionNames') {
          console.log(`   - ${issue.names.join(' vs ')}`);
        } else if (category === 'duplicateConstants') {
          console.log(`   - ${issue.name}: ${issue.differentValues.length}個の異なる値`);
        } else if (category === 'similarComponents') {
          console.log(`   - ${issue.name1} vs ${issue.name2} (類似度: ${Math.round(issue.similarity * 100)}%)`);
        } else if (category === 'conflictingAPIs') {
          console.log(`   - ${issue.path}: 重複メソッド ${issue.duplicateMethods.join(', ')}`);
        } else if (category === 'conflictingTypes') {
          console.log(`   - ${issue.name}: ${issue.definitions.length}箇所で定義`);
        } else if (category === 'duplicateRoutes') {
          console.log(`   - ${issue.path}: ${issue.files.length}個のファイル`);
        } else if (category === 'similarFileNames') {
          console.log(`   - ${issue.name1} vs ${issue.name2}`);
        } else if (category === 'conflictingSettings') {
          console.log(`   - ${issue.name}: ${issue.differentValues.length}個の異なる値`);
        }
      });
      
      if (issues.length > 3) {
        console.log(`   ... 他 ${issues.length - 3} 件`);
      }
      console.log('');
    }
  });
  
  if (totalIssues === 0) {
    console.log('✅ 意味の重複・矛盾は見つかりませんでした。');
  } else {
    console.log(`📈 総合結果: ${totalIssues} 件の意味的な問題が見つかりました`);
    console.log('\n💡 これらの問題は手動での確認と判断が必要です。');
  }
}

// ユーティリティ関数
function isSimilarName(name1, name2) {
  const similarity = calculateNameSimilarity(name1, name2);
  return similarity > 0.7; // 70%以上類似
}

function calculateNameSimilarity(name1, name2) {
  const longer = name1.length > name2.length ? name1 : name2;
  const shorter = name1.length > name2.length ? name2 : name1;
  
  if (longer.length === 0) return 1.0;
  
  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

function levenshteinDistance(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

function calculateSimilarity(content1, content2) {
  const words1 = content1.split(/\s+/);
  const words2 = content2.split(/\s+/);
  
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

function getCategoryName(category) {
  const names = {
    duplicateFunctionNames: '重複する関数名',
    similarFunctionNames: '類似する関数名',
    conflictingSettings: '矛盾する設定値',
    duplicateConstants: '重複する定数定義',
    similarComponents: '類似するコンポーネント',
    conflictingAPIs: '矛盾するAPIエンドポイント',
    duplicateValidations: '重複するバリデーション',
    conflictingTypes: '矛盾する型定義',
    duplicateRoutes: '重複するルーティング',
    similarFileNames: '類似するファイル名'
  };
  
  return names[category] || category;
}

// スクリプト実行
checkSemanticIssues().catch(console.error);
