/**
 * 既存のインデックスをチェック
 */

import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';

config({ path: '.env.local' });

const prisma = new PrismaClient();

async function checkExistingIndex() {
  try {
    console.log('🔍 既存のインデックスをチェック中...\n');

    const indexes = await prisma.$queryRaw<Array<{
      indexname: string;
      indexdef: string;
    }>>`
      SELECT 
        indexname,
        indexdef
      FROM pg_indexes
      WHERE tablename = 'party_members'
        AND indexname LIKE '%active%party%member%'
      ORDER BY indexname;
    `;

    if (indexes.length === 0) {
      console.log('✅ インデックスは存在しません。\n');
      return;
    }

    console.log(`見つかったインデックス: ${indexes.length}件\n`);
    indexes.forEach(idx => {
      console.log(`- ${idx.indexname}`);
      console.log(`  ${idx.indexdef}\n`);
    });

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  checkExistingIndex()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('❌ チェック失敗:', error);
      process.exit(1);
    });
}


