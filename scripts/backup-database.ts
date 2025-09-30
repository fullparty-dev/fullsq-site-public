import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function createBackup() {
  try {
    console.log('🔄 データベースのバックアップを作成中...');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-${timestamp}.json`;
    const backupPath = path.join('backups', backupFileName);
    
    // バックアップディレクトリが存在しない場合は作成
    if (!fs.existsSync('backups')) {
      fs.mkdirSync('backups');
    }
    
    const backupData: {
      timestamp: string;
      description: string;
      counts: Record<string, number>;
      data: Record<string, unknown>;
    } = {
      timestamp: new Date().toISOString(),
      description: 'Database backup created by script',
      counts: {},
      data: {}
    };
    
    // 全テーブルのデータを取得
    const modelNames = [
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
    
    for (const modelName of modelNames) {
      try {
        const data = await (prisma as any)[modelName].findMany();
        backupData.data[modelName + 's'] = data;
        backupData.counts[modelName + 's'] = data.length;
        console.log(`   ✅ ${modelName}: ${data.length}件`);
      } catch (error: unknown) {
        console.log(`   ❌ ${modelName}: エラー (${error instanceof Error ? error.message : String(error)})`);
        backupData.data[modelName + 's'] = [];
        backupData.counts[modelName + 's'] = 0;
      }
    }
    
    // バックアップファイルを保存
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
    
    console.log(`\\n✅ バックアップが完了しました！`);
    console.log(`📁 ファイル: ${backupPath}`);
    
    const totalTables = Object.keys(backupData.counts).length;
    const totalRecords = Object.values(backupData.counts).reduce((sum: number, count: unknown) => sum + (count as number), 0);
    
    console.log(`📊 総計: ${totalTables}テーブル, ${totalRecords}レコード`);
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ バックアップ作成中にエラーが発生しました:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

createBackup();
