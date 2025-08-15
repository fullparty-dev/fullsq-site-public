#!/usr/bin/env node

/**
 * 包括的スキーマ準拠性チェックスクリプト
 * src/types/schema.tsを唯一の真実の源として、すべてのフィールド名の統一をチェック
 */

const fs = require('fs');
const path = require('path');

// スキーマ定義（src/types/schema.tsから抽出）
const SCHEMA_DEFINITIONS = {
  // Party型のフィールド
  party: {
    // 基本フィールド
    id: 'string',
    gameId: 'string',
    gameTitle: 'string',
    modeId: 'string',
    type: 'string',
    title: 'string',
    message: 'string',
    startAt: 'string',
    maxMembers: 'number',
    requireFull: 'boolean',
    vcTool: 'string',
    acceptedDevices: 'string[]',
    rankRange: 'string[]',
    createdAt: 'string',
    updatedAt: 'string',
    isFullConfirmed: 'boolean',
    status: 'string',
    endedAt: 'string?',
    isRated: 'boolean',
    deletedAt: 'string?',
    
    // 統一されたフィールド名
    styleTags: 'string[]?',
    ageGroup: 'string?',
    roles: '{ role: string; max: number }[]?'
  },
  
  // User型のフィールド
  user: {
    id: 'string',
    displayID: 'string',
    name: 'string',
    avatarUrl: 'string?',
    bannerUrl: 'string?',
    bio: 'string?',
    clipUrl: 'string?',
    devices: 'string[]',
    createdAt: 'string',
    updatedAt: 'string',
    createdBy: 'string',
    termsAcceptedAt: 'string',
    isFirstLoginComplete: 'boolean',
    inviteCode: 'string',
    usedInviteCode: 'string?',
    deletedAt: 'string?'
  },
  
  // UserGameProfile型のフィールド
  userGameProfile: {
    userId: 'string',
    ingameId: 'Record<string, string>',
    vcId: 'Record<string, string>',
    ownedGames: 'string[]',
    ownedVcTools: 'string[]',
    isDiscordLinked: 'boolean',
    lastMatchedUserIds: 'string[]',
    hostedPartyCount: 'number',
    joinedPartyCount: 'number',
    reputationScore: 'number',
    joinedPartyIds: 'string[]',
    updatedAt: 'string'
  },
  
  // PartyMember型のフィールド
  partyMember: {
    partyId: 'string',
    userId: 'string',
    joinedAt: 'string',
    role: 'string?',
    status: 'string'
  },
  
  // UserProfile型のフィールド
  userProfile: {
    userId: 'string',
    updatedAt: 'string',
    learnedJoinProfile: 'object',
    activeHoursHistogram: 'Record<number, number>',
    learnedFilterBias: 'string[]',
    playStyleTags: 'string[]',
    postStyleTags: 'string[]',
    joinStyleTags: 'string[]'
  }
};

// 古いフィールド名のマッピング（修正が必要な箇所）
const FIELD_MAPPINGS = {
  // Party型
  'playStyle': 'styleTags',
  'ageStance': 'ageGroup',
  
  // User型
  'playStyle': 'playStyleTags',
  'ageStance': 'ageGroup',
  
  // UserGameProfile型
  'playStyle': 'playStyleTags',
  'ageStance': 'ageGroup'
};

// チェック対象のファイル拡張子
const TARGET_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];

// 除外するディレクトリ
const EXCLUDE_DIRS = [
  'node_modules',
  '.git',
  '.next',
  'out',
  'dist',
  'build',
  'coverage',
  'scripts'
];

// 除外するファイル
const EXCLUDE_FILES = [
  'check-comprehensive-schema-compliance.js',
  'check-schema-compliance.js',
  'schema.ts', // スキーマ定義ファイル自体は除外
  'mockData.ts' // モックデータは除外
];

/**
 * ディレクトリを再帰的に走査
 */
function walkDir(dir, callback) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (!EXCLUDE_DIRS.includes(file)) {
        walkDir(filePath, callback);
      }
    } else if (stat.isFile()) {
      const ext = path.extname(file);
      if (TARGET_EXTENSIONS.includes(ext) && !EXCLUDE_FILES.includes(file)) {
        callback(filePath);
      }
    }
  });
}

/**
 * ファイル内のスキーマ違反を検出
 */
function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const issues = [];
    
    // 古いフィールド名を検索
    Object.entries(FIELD_MAPPINGS).forEach(([oldField, newField]) => {
      // Prismaのテーブル名を除外するための正規表現
      const regex = new RegExp(`\\b${oldField}\\b(?!\\s*\\.\\s*findMany|\\s*\\.\\s*upsert|\\s*\\.\\s*count|\\s*\\.\\s*create|\\s*\\.\\s*update|\\s*\\.\\s*delete)`, 'g');
      const matches = content.match(regex);
      
      if (matches) {
        issues.push({
          type: 'old_field_name',
          oldField,
          newField,
          count: matches.length,
          lines: getLineNumbers(content, oldField)
        });
      }
    });
    
    // オブジェクトプロパティアクセスを検索
    const objectAccessPatterns = [
      /(\w+)\.(playStyle|ageStance)\b/g,
      /party\.(playStyle|ageStance)\b/g,
      /user\.(playStyle|ageStance)\b/g,
      /profile\.(playStyle|ageStance)\b/g
    ];
    
    objectAccessPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const objectName = match[1];
        const field = match[2];
        const newField = FIELD_MAPPINGS[field];
        
        issues.push({
          type: 'object_field_access',
          objectName,
          oldField: field,
          newField,
          line: getLineNumber(content, match.index)
        });
      }
    });
    
    // 型定義の不一致を検索
    const typePatterns = [
      /interface\s+\w+\s*\{[^}]*playStyle[^}]*\}/g,
      /type\s+\w+\s*=\s*\{[^}]*playStyle[^}]*\}/g,
      /interface\s+\w+\s*\{[^}]*ageStance[^}]*\}/g,
      /type\s+\w+\s*=\s*\{[^}]*ageStance[^}]*\}/g
    ];
    
    typePatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        issues.push({
          type: 'type_definition_mismatch',
          pattern: pattern.source,
          count: matches.length,
          lines: getLineNumbers(content, pattern.source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        });
      }
    });
    
    if (issues.length > 0) {
      return {
        file: filePath,
        issues
      };
    }
    
    return null;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return null;
  }
}

/**
 * 文字列内の特定の単語の行番号を取得
 */
function getLineNumbers(content, word) {
  const lines = content.split('\n');
  const lineNumbers = [];
  
  lines.forEach((line, index) => {
    if (line.includes(word)) {
      lineNumbers.push(index + 1);
    }
  });
  
  return lineNumbers;
}

/**
 * 文字列内の特定の位置の行番号を取得
 */
function getLineNumber(content, position) {
  const beforePosition = content.substring(0, position);
  return beforePosition.split('\n').length;
}

/**
 * スキーマ定義ファイルの整合性をチェック
 */
function checkSchemaFile() {
  const schemaPath = path.join(__dirname, '..', 'src', 'types', 'schema.ts');
  
  if (!fs.existsSync(schemaPath)) {
    console.error('❌ スキーマファイルが見つかりません:', schemaPath);
    return false;
  }
  
  try {
    const content = fs.readFileSync(schemaPath, 'utf8');
    
    // 必要な型定義が存在するかチェック
    const requiredTypes = ['Party', 'User', 'UserGameProfile', 'PartyMember', 'UserProfile'];
    const missingTypes = [];
    
    requiredTypes.forEach(type => {
      if (!content.includes(`export type ${type}`) && !content.includes(`type ${type}`)) {
        missingTypes.push(type);
      }
    });
    
    if (missingTypes.length > 0) {
      console.error('❌ スキーマファイルに不足している型定義:', missingTypes);
      return false;
    }
    
    console.log('✅ スキーマファイルの整合性チェック完了');
    return true;
  } catch (error) {
    console.error('❌ スキーマファイルの読み込みエラー:', error.message);
    return false;
  }
}

/**
 * メイン処理
 */
function main() {
  console.log('🔍 包括的スキーマ準拠性チェックを開始...\n');
  
  // スキーマファイルの整合性をチェック
  if (!checkSchemaFile()) {
    return;
  }
  
  const projectRoot = path.resolve(__dirname, '..');
  const results = [];
  
  // srcディレクトリを走査
  const srcDir = path.join(projectRoot, 'src');
  if (fs.existsSync(srcDir)) {
    walkDir(srcDir, (filePath) => {
      const result = checkFile(filePath);
      if (result) {
        results.push(result);
      }
    });
  }
  
  // 結果を表示
  if (results.length === 0) {
    console.log('✅ すべてのファイルがスキーマに準拠しています！');
    return;
  }
  
  console.log(`❌ ${results.length}個のファイルでスキーマ違反を検出しました:\n`);
  
  results.forEach(result => {
    console.log(`📁 ${path.relative(projectRoot, result.file)}`);
    
    result.issues.forEach(issue => {
      if (issue.type === 'old_field_name') {
        console.log(`  ⚠️  "${issue.oldField}" → "${issue.newField}" (${issue.count}回)`);
        if (issue.lines.length > 0) {
          console.log(`     行: ${issue.lines.join(', ')}`);
        }
      } else if (issue.type === 'object_field_access') {
        console.log(`  ⚠️  ${issue.objectName}.${issue.oldField} → ${issue.objectName}.${issue.newField} (行 ${issue.line})`);
      } else if (issue.type === 'type_definition_mismatch') {
        console.log(`  ⚠️  型定義の不一致: ${issue.pattern} (${issue.count}回)`);
        if (issue.lines.length > 0) {
          console.log(`     行: ${issue.lines.join(', ')}`);
        }
      }
    });
    console.log('');
  });
  
  console.log('💡 修正が必要な箇所:');
  console.log('  - playStyle → styleTags (Party型) / playStyleTags (User型)');
  console.log('  - ageStance → ageGroup');
  console.log('  - party.playStyle → party.styleTags[0]');
  console.log('  - party.ageStance → party.ageGroup');
  console.log('  - user.playStyle → user.playStyleTags');
  console.log('  - user.ageStance → user.ageGroup');
  console.log('');
  console.log('🎯 目標: src/types/schema.tsを唯一の真実の源として、すべてのフィールド名を統一');
}

// スクリプト実行
if (require.main === module) {
  main();
}

module.exports = { checkFile, walkDir, checkSchemaFile };
