import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function validateBackup() {
  try {
    console.log('🔍 バックアップの完全性を検証中...');
    
    // Prismaスキーマから全モデル名を取得
    const schemaContent = fs.readFileSync('prisma/schema.prisma', 'utf8');
    const modelMatches = schemaContent.match(/^model\s+(\w+)/gm);
    const schemaModels = modelMatches?.map(match => {
      const modelName = match.replace(/^model\s+/, '');
      return modelName.charAt(0).toLowerCase() + modelName.slice(1);
    }) || [];
    
    console.log(`📊 スキーマのモデル数: ${schemaModels.length}`);
    
    // バックアップスクリプトのモデル名
    const backupModels = [
      'user', 'userAccount', 'userSettings', 'userGameProfile', 'userGameId', 'userVcId',
      'userRelation', 'userProfile', 'userItem', 'userItemEquipped',
      'party', 'partyMember', 'partyChatMessage',
      'directMessage', 'dMLog', 'reportLog', 'matchHistory',
      'notification', 'coinTransaction',
      'shopItemUser', 'shopItemGlobal', 'item',
      'game', 'gameRankInfo', 'gameMode', 'gameMaxMembers', 'gameStyleTags', 'roleDefinition',
      'plan', 'badge', 'vcTool', 'device', 'ageGroup',
      'partyStatus', 'partyType', 'userRole', 'relationType', 'userStatus',
      'adminLog'
    ];
    
    console.log(`📊 バックアップスクリプトのモデル数: ${backupModels.length}`);
    
    // 差分を確認
    const missingInBackup = schemaModels.filter(model => !backupModels.includes(model));
    const extraInBackup = backupModels.filter(model => !schemaModels.includes(model));
    
    if (missingInBackup.length > 0) {
      console.log('❌ バックアップに不足しているモデル:');
      missingInBackup.forEach(model => console.log(`   - ${model}`));
    }
    
    if (extraInBackup.length > 0) {
      console.log('⚠️ バックアップに余分なモデル:');
      extraInBackup.forEach(model => console.log(`   - ${model}`));
    }
    
    if (missingInBackup.length === 0 && extraInBackup.length === 0) {
      console.log('✅ バックアップスクリプトは完全です！');
    } else {
      console.log('❌ バックアップスクリプトに問題があります');
      process.exit(1);
    }
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ 検証中にエラーが発生しました:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

validateBackup();
