const fs = require('fs');
const path = require('path');
const glob = require('glob');

// プロジェクトルート
const projectRoot = process.cwd();

// 検索対象のファイル
const searchPattern = 'src/**/*.{ts,tsx}';

// 除外するディレクトリ
const excludeDirs = [
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
  '.git'
];

async function checkTypeDuplicates() {
  console.log('🔍 型定義の重複を詳細分析中...\n');

  // すべてのファイルを取得
  const files = glob.sync(searchPattern, {
    cwd: projectRoot,
    ignore: excludeDirs.map(dir => `**/${dir}/**`),
    absolute: true
  });

  console.log(`📁 検索対象ファイル数: ${files.length}\n`);

  const typeDefinitions = new Map(); // 型名 -> [定義詳細]

  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    try {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      
      // 型定義を検索
      const typePatterns = [
        {
          pattern: /type\s+(\w+)\s*=\s*([^;]+);?/g,
          type: 'type'
        },
        {
          pattern: /interface\s+(\w+)\s*{([^}]+)}/g,
          type: 'interface'
        },
        {
          pattern: /export\s+type\s+(\w+)\s*=\s*([^;]+);?/g,
          type: 'export type'
        },
        {
          pattern: /export\s+interface\s+(\w+)\s*{([^}]+)}/g,
          type: 'export interface'
        }
      ];
      
      lines.forEach((line, index) => {
        typePatterns.forEach(({ pattern, type }) => {
          let match;
          while ((match = pattern.exec(line)) !== null) {
            const typeName = match[1];
            const typeDefinition = match[2] || match[0];
            
            const definition = {
              name: typeName,
              type: type,
              definition: typeDefinition.trim(),
              file: relativePath,
              line: index + 1,
              fullLine: line.trim()
            };
            
            if (typeDefinitions.has(typeName)) {
              const existing = typeDefinitions.get(typeName);
              existing.push(definition);
            } else {
              typeDefinitions.set(typeName, [definition]);
            }
          }
        });
      });
      
    } catch (error) {
      console.log(`❌ ファイル読み込みエラー: ${relativePath}`);
    }
  }

  // 重複する型定義を分析
  const duplicates = [];
  const conflicts = [];

  typeDefinitions.forEach((definitions, typeName) => {
    if (definitions.length > 1) {
      duplicates.push({
        name: typeName,
        definitions: definitions,
        count: definitions.length
      });

      // 定義内容が異なる場合は矛盾として記録
      const uniqueDefinitions = [...new Set(definitions.map(d => d.definition))];
      if (uniqueDefinitions.length > 1) {
        conflicts.push({
          name: typeName,
          definitions: definitions,
          uniqueDefinitions: uniqueDefinitions,
          count: definitions.length
        });
      }
    }
  });

  // 結果を表示
  console.log('📊 型定義の重複分析結果:\n');

  console.log(`🔍 重複する型定義: ${duplicates.length} 件`);
  console.log(`⚠️ 矛盾する型定義: ${conflicts.length} 件\n`);

  // 重複の詳細を表示
  if (duplicates.length > 0) {
    console.log('📋 重複する型定義の詳細:\n');
    
    duplicates.slice(0, 10).forEach((duplicate, index) => {
      console.log(`${index + 1}. ${duplicate.name} (${duplicate.count}箇所で定義)`);
      
      duplicate.definitions.forEach((def, defIndex) => {
        console.log(`   ${defIndex + 1}. ${def.file}:${def.line} (${def.type})`);
        console.log(`      ${def.fullLine.substring(0, 100)}${def.fullLine.length > 100 ? '...' : ''}`);
      });
      console.log('');
    });

    if (duplicates.length > 10) {
      console.log(`   ... 他 ${duplicates.length - 10} 件`);
      console.log('');
    }
  }

  // 矛盾の詳細を表示
  if (conflicts.length > 0) {
    console.log('🚨 矛盾する型定義の詳細:\n');
    
    conflicts.slice(0, 5).forEach((conflict, index) => {
      console.log(`${index + 1}. ${conflict.name} (${conflict.count}箇所で異なる定義)`);
      
      conflict.definitions.forEach((def, defIndex) => {
        console.log(`   ${defIndex + 1}. ${def.file}:${def.line} (${def.type})`);
        console.log(`      定義: ${def.definition.substring(0, 80)}${def.definition.length > 80 ? '...' : ''}`);
      });
      console.log('');
    });

    if (conflicts.length > 5) {
      console.log(`   ... 他 ${conflicts.length - 5} 件`);
      console.log('');
    }
  }

  // カテゴリ別分析
  console.log('📈 カテゴリ別分析:\n');
  
  const categories = {
    'User関連': [],
    'Party関連': [],
    'Game関連': [],
    'API関連': [],
    'その他': []
  };

  duplicates.forEach(duplicate => {
    const name = duplicate.name.toLowerCase();
    if (name.includes('user')) {
      categories['User関連'].push(duplicate);
    } else if (name.includes('party')) {
      categories['Party関連'].push(duplicate);
    } else if (name.includes('game')) {
      categories['Game関連'].push(duplicate);
    } else if (name.includes('api') || name.includes('request') || name.includes('response')) {
      categories['API関連'].push(duplicate);
    } else {
      categories['その他'].push(duplicate);
    }
  });

  Object.entries(categories).forEach(([category, items]) => {
    if (items.length > 0) {
      console.log(`${category}: ${items.length} 件`);
      items.slice(0, 3).forEach(item => {
        console.log(`   - ${item.name} (${item.count}箇所)`);
      });
      if (items.length > 3) {
        console.log(`   ... 他 ${items.length - 3} 件`);
      }
      console.log('');
    }
  });

  // 推奨対応
  console.log('💡 推奨対応:\n');
  
  if (conflicts.length > 0) {
    console.log('🚨 最優先: 矛盾する型定義の統合');
    console.log('   - 同じ名前で異なる定義がある型は即座に統合が必要');
    console.log('   - 型の名前を変更するか、定義を統一する');
    console.log('');
  }

  if (duplicates.length > conflicts.length) {
    console.log('🟡 中優先度: 重複する型定義の整理');
    console.log('   - 同じ定義が複数箇所にある場合は、一箇所に集約');
    console.log('   - インポート/エクスポートの整理');
    console.log('');
  }

  console.log('📋 具体的な対応手順:');
  console.log('1. 矛盾する型定義を特定し、統合または名前変更');
  console.log('2. 重複する型定義を一箇所に集約');
  console.log('3. インポート文を整理');
  console.log('4. 型定義ファイルの構造を見直し');
}

// スクリプト実行
checkTypeDuplicates().catch(console.error);
