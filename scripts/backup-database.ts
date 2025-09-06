/**
 * データベースバックアップスクリプト
 * 
 * 使用方法:
 * npx tsx scripts/backup-database.ts
 */

import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();

// バックアップファイル名生成
function generateBackupFileName(): string {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `backup_before_mock_users_${timestamp}.json`;
}

// データベースバックアップ
async function backupDatabase() {
  try {
    console.log('🚀 データベースバックアップを開始します...');
    
    // 各テーブルのデータを取得
    const backup = {
      timestamp: new Date().toISOString(),
      users: await prisma.user.findMany(),
      userAccounts: await prisma.userAccount.findMany(),
      userGameProfiles: await prisma.userGameProfile.findMany(),
      userSettings: await prisma.userSettings.findMany(),
      userProfiles: await prisma.userProfile.findMany(),
      parties: await prisma.party.findMany(),
      partyMembers: await prisma.partyMember.findMany(),
      directMessages: await prisma.directMessage.findMany(),
      partyChatMessages: await prisma.partyChatMessage.findMany(),
      matchHistory: await prisma.matchHistory.findMany(),
      dmLogs: await prisma.dMLog.findMany(),
      reportLogs: await prisma.reportLog.findMany(),
      userRelations: await prisma.userRelation.findMany(),
      notifications: await prisma.notification.findMany(),
      coinTransactions: await prisma.coinTransaction.findMany(),
      userItems: await prisma.userItem.findMany(),
      userItemEquipped: await prisma.userItemEquipped.findMany(),
      shopItemUsers: await prisma.shopItemUser.findMany(),
      userGameIds: await prisma.userGameId.findMany(),
      userVcIds: await prisma.userVcId.findMany(),
    };
    
    // バックアップファイルに保存
    const backupFileName = generateBackupFileName();
    const backupPath = join(process.cwd(), 'backups', backupFileName);
    
    // backupsディレクトリが存在しない場合は作成
    const fs = require('fs');
    if (!fs.existsSync(join(process.cwd(), 'backups'))) {
      fs.mkdirSync(join(process.cwd(), 'backups'));
    }
    
    writeFileSync(backupPath, JSON.stringify(backup, null, 2));
    
    console.log('✅ データベースバックアップ完了！');
    console.log(`📁 バックアップファイル: ${backupPath}`);
    console.log(`📊 バックアップ内容:`);
    console.log(`   - ユーザー: ${backup.users.length}人`);
    console.log(`   - パーティ: ${backup.parties.length}個`);
    console.log(`   - パーティメンバー: ${backup.partyMembers.length}人`);
    console.log(`   - その他テーブル: ${Object.keys(backup).length - 4}個`);
    
    return backupPath;
    
  } catch (error) {
    console.error('❌ バックアップ中にエラーが発生しました:', error);
    throw error;
  }
}

// メイン実行関数
async function main() {
  try {
    const backupPath = await backupDatabase();
    console.log('\n🎯 次のステップ:');
    console.log('   - モックユーザー作成スクリプトを実行');
    console.log('   - 問題が発生した場合はバックアップから復元可能');
    console.log(`   - 復元コマンド: npx tsx scripts/restore-database.ts ${backupPath}`);
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
if (require.main === module) {
  main();
}
