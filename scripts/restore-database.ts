import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function restoreDatabase(backupFilePath: string) {
  try {
    console.log('🔄 データベースの復元を開始...');
    
    // バックアップファイルを読み込み
    if (!fs.existsSync(backupFilePath)) {
      throw new Error(`バックアップファイルが見つかりません: ${backupFilePath}`);
    }
    
    const backupData: {
      timestamp: string;
      description: string;
      counts: Record<string, number>;
      data: Record<string, unknown>;
    } = JSON.parse(fs.readFileSync(backupFilePath, 'utf8'));
    console.log(`📁 バックアップファイル: ${backupFilePath}`);
    console.log(`📅 作成日時: ${backupData.timestamp}`);
    
    // テーブル名のマッピング（バックアップのキー名 → Prismaモデル名）
    const tableMapping: { [key: string]: string } = {
      'users': 'user',
      'userAccounts': 'userAccount',
      'userSettings': 'userSettings',
      'userGameProfiles': 'userGameProfile',
      'userGameIds': 'userGameId',
      'userVcIds': 'userVcId',
      'userRelations': 'userRelation',
      'userProfiles': 'userProfile',
      'userItems': 'userItem',
      'userItemEquippeds': 'userItemEquipped',
      'parties': 'party',
      'partyMembers': 'partyMember',
      'partyChatMessages': 'partyChatMessage',
      'directMessages': 'directMessage',
      'dMLogs': 'dMLog',
      'reportLogs': 'reportLog',
      'matchHistories': 'matchHistory',
      'notifications': 'notification',
      'coinTransactions': 'coinTransaction',
      'shopItemUsers': 'shopItemUser',
      'shopItemGlobals': 'shopItemGlobal',
      'items': 'item',
      'games': 'game',
      'gameRankInfos': 'gameRankInfo',
      'gameModes': 'gameMode',
      'gameMaxMembers': 'gameMaxMembers',
      'gameStyleTags': 'gameStyleTags',
      'roleDefinitions': 'roleDefinition',
      'plans': 'plan',
      'badges': 'badge',
      'vcTools': 'vcTool',
      'devices': 'device',
      'ageGroups': 'ageGroup',
      'partyStatuses': 'partyStatus',
      'partyTypes': 'partyType',
      'userRoles': 'userRole',
      'relationTypes': 'relationType',
      'userStatuses': 'userStatus',
      'adminLogs': 'adminLog'
    };
    
    // 復元順序（外部キー制約を考慮）
    const restoreOrder = [
      'games', 'gameRankInfos', 'gameModes', 'gameMaxMembers', 'gameStyleTags', 'roleDefinitions',
      'plans', 'badges', 'vcTools', 'devices', 'ageGroups',
      'partyStatuses', 'partyTypes', 'userRoles', 'relationTypes', 'userStatuses',
      'items', 'shopItemGlobals',
      'users', 'userAccounts', 'userSettings', 'userGameProfiles', 'userGameIds', 'userVcIds',
      'userRelations', 'userProfiles', 'userItems', 'userItemEquippeds',
      'parties', 'partyMembers', 'partyChatMessages',
      'directMessages', 'dMLogs', 'reportLogs', 'matchHistories',
      'notifications', 'coinTransactions', 'shopItemUsers', 'adminLogs'
    ];
    
    let totalRestored = 0;
    
    for (const tableName of restoreOrder) {
      const modelName = tableMapping[tableName];
      if (!modelName) {
        console.log(`   ⚠️  マッピングが見つかりません: ${tableName}`);
        continue;
      }
      
      const data = backupData.data[tableName] as unknown[];
      if (!data || data.length === 0) {
        console.log(`   ⏭️  ${tableName}: データなし`);
        continue;
      }
      
      try {
        // 既存データを削除（外部キー制約を考慮して順序を守る）
        await (prisma as any)[modelName].deleteMany();
        
        // データを復元
        if (data.length > 0) {
          await (prisma as any)[modelName].createMany({
            data: data,
            skipDuplicates: true
          });
        }
        
        console.log(`   ✅ ${tableName}: ${data.length}件を復元`);
        totalRestored += data.length;
        
      } catch (error: unknown) {
        console.log(`   ❌ ${tableName}: エラー (${error instanceof Error ? error.message : String(error)})`);
        
        // エラーの詳細を表示
        if (error && typeof error === 'object' && 'code' in error) {
          if (error.code === 'P2002') {
            console.log(`      → 重複キーエラー: ${(error as any).meta?.target}`);
          } else if (error.code === 'P2003') {
            console.log(`      → 外部キー制約エラー: ${(error as any).meta?.field_name}`);
          }
        }
      }
    }
    
    console.log(`\\n✅ データベースの復元が完了しました！`);
    console.log(`📊 総復元レコード数: ${totalRestored}件`);
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ 復元中にエラーが発生しました:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

// コマンドライン引数からバックアップファイルパスを取得
const backupFilePath = process.argv[2];

if (!backupFilePath) {
  console.error('❌ 使用方法: npx tsx scripts/restore-database.ts <バックアップファイルパス>');
  console.error('例: npx tsx scripts/restore-database.ts backups/backup-2025-09-27T06-59-07-544Z.json');
  process.exit(1);
}

restoreDatabase(backupFilePath);
