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

// 問題のパターン
const issues = {
  consoleLogs: [],
  todoComments: [],
  fixmeComments: [],
  longFunctions: [],
  largeFiles: [],
  duplicateImports: [],
  unusedVariables: [],
  hardcodedStrings: [],
  magicNumbers: []
};

async function checkCodeQuality() {
  console.log('🔍 コード品質チェックを開始...\n');

  // すべてのファイルを取得
  const files = glob.sync(searchPattern, {
    cwd: projectRoot,
    ignore: excludeDirs.map(dir => `**/${dir}/**`),
    absolute: true
  });

  console.log(`📁 検索対象ファイル数: ${files.length}\n`);

  for (const file of files) {
    const relativePath = path.relative(projectRoot, file);
    
    try {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      
      // ファイルサイズチェック
      if (content.length > 10000) {
        issues.largeFiles.push({
          file: relativePath,
          size: content.length,
          lines: lines.length
        });
      }

      // 各行をチェック
      lines.forEach((line, index) => {
        const lineNumber = index + 1;
        
        // console.log チェック
        if (line.includes('console.log(') && !line.includes('// TODO: Remove console.log')) {
          issues.consoleLogs.push({
            file: relativePath,
            line: lineNumber,
            content: line.trim()
          });
        }

        // TODO コメントチェック
        if (line.includes('TODO:') || line.includes('// TODO')) {
          issues.todoComments.push({
            file: relativePath,
            line: lineNumber,
            content: line.trim()
          });
        }

        // FIXME コメントチェック
        if (line.includes('FIXME:') || line.includes('// FIXME')) {
          issues.fixmeComments.push({
            file: relativePath,
            line: lineNumber,
            content: line.trim()
          });
        }

        // ハードコードされた文字列チェック
        const hardcodedPatterns = [
          /['"`][^'"`]{20,}['"`]/g, // 20文字以上の文字列
          /['"`](https?:\/\/[^'"`]+)['"`]/g, // URL
          /['"`](\d{4}-\d{2}-\d{2})['"`]/g, // 日付
          /['"`](\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})['"`]/g // IPアドレス
        ];

        hardcodedPatterns.forEach(pattern => {
          const matches = line.match(pattern);
          if (matches) {
            issues.hardcodedStrings.push({
              file: relativePath,
              line: lineNumber,
              content: line.trim(),
              matches: matches
            });
          }
        });

        // マジックナンバーチェック
        const magicNumberPattern = /\b\d{3,}\b/g;
        const magicNumbers = line.match(magicNumberPattern);
        if (magicNumbers && !line.includes('// Magic number')) {
          issues.magicNumbers.push({
            file: relativePath,
            line: lineNumber,
            content: line.trim(),
            numbers: magicNumbers
          });
        }
      });

      // 関数の長さチェック
      const functionPattern = /function\s+\w+\s*\([^)]*\)\s*\{/g;
      let functionMatch;
      while ((functionMatch = functionPattern.exec(content)) !== null) {
        const startIndex = functionMatch.index;
        const functionStart = content.indexOf('{', startIndex);
        
        if (functionStart !== -1) {
          let braceCount = 1;
          let endIndex = functionStart + 1;
          
          while (braceCount > 0 && endIndex < content.length) {
            if (content[endIndex] === '{') braceCount++;
            if (content[endIndex] === '}') braceCount--;
            endIndex++;
          }
          
          const functionContent = content.substring(functionStart + 1, endIndex - 1);
          const functionLines = functionContent.split('\n').length;
          
          if (functionLines > 50) {
            issues.longFunctions.push({
              file: relativePath,
              function: functionMatch[0].split('(')[0].split(' ')[1],
              lines: functionLines
            });
          }
        }
      }

      // 重複インポートチェック
      const importLines = lines.filter(line => line.trim().startsWith('import'));
      const importSet = new Set();
      const duplicates = [];
      
      importLines.forEach(line => {
        if (importSet.has(line.trim())) {
          duplicates.push(line.trim());
        } else {
          importSet.add(line.trim());
        }
      });
      
      if (duplicates.length > 0) {
        issues.duplicateImports.push({
          file: relativePath,
          duplicates: duplicates
        });
      }

    } catch (error) {
      console.log(`❌ ファイル読み込みエラー: ${relativePath} - ${error.message}`);
    }
  }

  // 結果を表示
  console.log('📊 コード品質チェック結果:\n');

  // 大きなファイル
  if (issues.largeFiles.length > 0) {
    console.log('📁 大きなファイル (>10KB):');
    issues.largeFiles.forEach(file => {
      console.log(`   - ${file.file} (${file.size}文字, ${file.lines}行)`);
    });
    console.log('');
  }

  // console.log
  if (issues.consoleLogs.length > 0) {
    console.log('🐛 console.log 文:');
    issues.consoleLogs.forEach(log => {
      console.log(`   - ${log.file}:${log.line} - ${log.content}`);
    });
    console.log('');
  }

  // TODO コメント
  if (issues.todoComments.length > 0) {
    console.log('📝 TODO コメント:');
    issues.todoComments.forEach(todo => {
      console.log(`   - ${todo.file}:${todo.line} - ${todo.content}`);
    });
    console.log('');
  }

  // FIXME コメント
  if (issues.fixmeComments.length > 0) {
    console.log('⚠️ FIXME コメント:');
    issues.fixmeComments.forEach(fixme => {
      console.log(`   - ${fixme.file}:${fixme.line} - ${fixme.content}`);
    });
    console.log('');
  }

  // 長い関数
  if (issues.longFunctions.length > 0) {
    console.log('📏 長い関数 (>50行):');
    issues.longFunctions.forEach(func => {
      console.log(`   - ${func.file} - ${func.function} (${func.lines}行)`);
    });
    console.log('');
  }

  // 重複インポート
  if (issues.duplicateImports.length > 0) {
    console.log('🔄 重複インポート:');
    issues.duplicateImports.forEach(dup => {
      console.log(`   - ${dup.file}:`);
      dup.duplicates.forEach(importLine => {
        console.log(`     ${importLine}`);
      });
    });
    console.log('');
  }

  // ハードコードされた文字列
  if (issues.hardcodedStrings.length > 0) {
    console.log('🔗 ハードコードされた文字列:');
    issues.hardcodedStrings.slice(0, 10).forEach(str => {
      console.log(`   - ${str.file}:${str.line} - ${str.content.substring(0, 100)}...`);
    });
    if (issues.hardcodedStrings.length > 10) {
      console.log(`   ... 他 ${issues.hardcodedStrings.length - 10} 件`);
    }
    console.log('');
  }

  // マジックナンバー
  if (issues.magicNumbers.length > 0) {
    console.log('🔢 マジックナンバー:');
    issues.magicNumbers.slice(0, 10).forEach(num => {
      console.log(`   - ${num.file}:${num.line} - ${num.content.substring(0, 100)}...`);
    });
    if (issues.magicNumbers.length > 10) {
      console.log(`   ... 他 ${issues.magicNumbers.length - 10} 件`);
    }
    console.log('');
  }

  // サマリー
  const totalIssues = Object.values(issues).reduce((sum, arr) => sum + arr.length, 0);
  console.log(`📈 総合結果: ${totalIssues} 件の問題が見つかりました`);
  
  if (totalIssues === 0) {
    console.log('✅ コード品質は良好です！');
  } else {
    console.log('💡 上記の問題を修正することをお勧めします。');
  }
}

// スクリプト実行
checkCodeQuality().catch(console.error);
