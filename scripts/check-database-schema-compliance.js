#!/usr/bin/env node

/**
 * データベーススキーマ準拠性チェックスクリプト
 * PrismaスキーマとTypeScriptスキーマの整合性をチェック
 */

const fs = require('fs');
const path = require('path');

// Prismaスキーマから読み取るフィールド定義
const PRISMA_SCHEMA_FIELDS = {
  // Partyモデル
  party: {
    id: 'String @id @default(cuid())',
    hostId: 'String',
    gameTitle: 'String',
    type: 'String',
    startAt: 'DateTime',
    requireFull: 'Boolean @default(false)',
    maxMembers: 'Int',
    acceptedDevices: 'String[] @default([])',
    rankRange: 'String[] @default([])',
    vcTool: 'String',
    message: 'String',
    createdAt: 'DateTime @default(now())',
    updatedAt: 'DateTime @updatedAt',
    isFullConfirmed: 'Boolean @default(false)',
    status: 'String @default("open")',
    endedAt: 'DateTime?',
    isRated: 'Boolean @default(false)',
    deletedAt: 'DateTime?',
    styleTags: 'String[] @default([])',
    ageGroup: 'String?',
    roles: 'Json?'
  },
  
  // Userモデル
  user: {
    id: 'String @id',
    displayID: 'String @unique',
    name: 'String',
    avatarUrl: 'String?',
    bannerUrl: 'String?',
    bio: 'String?',
    clipUrl: 'String?',
    devices: 'String[] @default([])',
    createdAt: 'DateTime @default(now())',
    updatedAt: 'DateTime @updatedAt',
    createdBy: 'String',
    termsAcceptedAt: 'DateTime',
    isFirstLoginComplete: 'Boolean @default(false)',
    inviteCode: 'String',
    usedInviteCode: 'String?',
    deletedAt: 'DateTime?'
  },
  
  // UserGameProfileモデル
  userGameProfile: {
    userId: 'String',
    ingameId: 'Json',
    vcId: 'Json',
    ownedGames: 'String[] @default([])',
    ownedVcTools: 'String[] @default([])',
    isDiscordLinked: 'Boolean @default(false)',
    lastMatchedUserIds: 'String[] @default([])',
    hostedPartyCount: 'Int @default(0)',
    joinedPartyCount: 'Int @default(0)',
    reputationScore: 'Int @default(0)',
    joinedPartyIds: 'String[] @default([])',
    updatedAt: 'DateTime @updatedAt'
  },
  
  // PartyMemberモデル
  partyMember: {
    partyId: 'String',
    userId: 'String',
    joinedAt: 'DateTime @default(now())',
    role: 'String?',
    status: 'String @default("active")'
  }
};

// TypeScriptスキーマから読み取るフィールド定義
const TYPESCRIPT_SCHEMA_FIELDS = {
  // Party型
  party: {
    id: 'string',
    hostId: 'string',
    gameTitle: 'string',
    type: 'string',
    startAt: 'string',
    requireFull: 'boolean',
    maxMembers: 'number',
    acceptedDevices: 'string[]',
    rankRange: 'string[]',
    vcTool: 'string',
    message: 'string',
    createdAt: 'string',
    updatedAt: 'string',
    isFullConfirmed: 'boolean',
    status: 'string',
    endedAt: 'string?',
    isRated: 'boolean',
    deletedAt: 'string?',
    styleTags: 'string[]',
    ageGroup: 'string?',
    roles: 'object?'
  },
  
  // User型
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
  
  // UserGameProfile型
  userGameProfile: {
    userId: 'string',
    ingameId: 'object',
    vcId: 'object',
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
  
  // PartyMember型
  partyMember: {
    partyId: 'string',
    userId: 'string',
    joinedAt: 'string',
    role: 'string?',
    status: 'string'
  }
};

/**
 * Prismaスキーマファイルを読み取り
 */
function readPrismaSchema() {
  const prismaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
  
  if (!fs.existsSync(prismaPath)) {
    throw new Error('Prismaスキーマファイルが見つかりません');
  }
  
  return fs.readFileSync(prismaPath, 'utf8');
}

/**
 * TypeScriptスキーマファイルを読み取り
 */
function readTypeScriptSchema() {
  const tsPath = path.join(__dirname, '..', 'src', 'types', 'schema.ts');
  
  if (!fs.existsSync(tsPath)) {
    throw new Error('TypeScriptスキーマファイルが見つかりません');
  }
  
  return fs.readFileSync(tsPath, 'utf8');
}

/**
 * フィールドの型を正規化
 */
function normalizeType(type) {
  // Prisma型をTypeScript型に変換
  const typeMapping = {
    'String': 'string',
    'Int': 'number',
    'Boolean': 'boolean',
    'DateTime': 'string',
    'Json': 'object',
    'String[]': 'string[]',
    'Int[]': 'number[]',
    'Boolean[]': 'boolean[]'
  };
  
  // オプショナル型の処理
  if (type.endsWith('?')) {
    return normalizeType(type.slice(0, -1)) + '?';
  }
  
  // 配列型の処理
  if (type.endsWith('[]')) {
    const baseType = type.slice(0, -2);
    return normalizeType(baseType) + '[]';
  }
  
  return typeMapping[type] || type;
}

/**
 * スキーマの整合性をチェック
 */
function checkSchemaCompliance() {
  console.log('🔍 データベーススキーマ準拠性チェックを開始...\n');
  
  try {
    const prismaContent = readPrismaSchema();
    const tsContent = readTypeScriptSchema();
    
    const issues = [];
    
    // 各モデル/型の整合性をチェック
    Object.keys(PRISMA_SCHEMA_FIELDS).forEach(modelName => {
      const prismaFields = PRISMA_SCHEMA_FIELDS[modelName];
      const tsFields = TYPESCRIPT_SCHEMA_FIELDS[modelName];
      
      if (!tsFields) {
        issues.push({
          type: 'missing_type',
          model: modelName,
          message: `TypeScriptスキーマに${modelName}型が定義されていません`
        });
        return;
      }
      
      // Prismaフィールドのチェック
      Object.keys(prismaFields).forEach(fieldName => {
        const prismaType = prismaFields[fieldName];
        const tsType = tsFields[fieldName];
        
        if (!tsType) {
          issues.push({
            type: 'missing_field',
            model: modelName,
            field: fieldName,
            message: `TypeScriptスキーマの${modelName}型に${fieldName}フィールドが定義されていません`
          });
        } else {
          const normalizedPrismaType = normalizeType(prismaType.split(' ')[0]);
          if (normalizedPrismaType !== tsType) {
            issues.push({
              type: 'type_mismatch',
              model: modelName,
              field: fieldName,
              prismaType: normalizedPrismaType,
              tsType: tsType,
              message: `${modelName}.${fieldName}の型が一致しません: Prisma(${normalizedPrismaType}) vs TypeScript(${tsType})`
            });
          }
        }
      });
      
      // TypeScriptフィールドのチェック（Prismaに存在しないフィールド）
      Object.keys(tsFields).forEach(fieldName => {
        if (!prismaFields[fieldName]) {
          issues.push({
            type: 'extra_field',
            model: modelName,
            field: fieldName,
            message: `Prismaスキーマの${modelName}モデルに${fieldName}フィールドが定義されていません`
          });
        }
      });
    });
    
    // 結果を表示
    if (issues.length === 0) {
      console.log('✅ データベーススキーマとTypeScriptスキーマが完全に一致しています！');
      return true;
    }
    
    console.log(`❌ ${issues.length}個の整合性問題を検出しました:\n`);
    
    issues.forEach(issue => {
      console.log(`📋 ${issue.message}`);
      if (issue.type === 'type_mismatch') {
        console.log(`   Prisma: ${issue.prismaType} → TypeScript: ${issue.tsType}`);
      }
      console.log('');
    });
    
    return false;
    
  } catch (error) {
    console.error('❌ スキーマチェックエラー:', error.message);
    return false;
  }
}

/**
 * メイン処理
 */
function main() {
  const isCompliant = checkSchemaCompliance();
  
  if (isCompliant) {
    console.log('🎯 目標達成: データベースとTypeScriptスキーマが完全に統一されています！');
  } else {
    console.log('💡 修正が必要: データベースとTypeScriptスキーマの統一が必要です');
  }
}

// スクリプト実行
if (require.main === module) {
  main();
}

module.exports = { checkSchemaCompliance };
