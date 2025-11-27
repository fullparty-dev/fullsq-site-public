/**
 * SoloSqでカジュアルモードなのにランクレンジが設定されているデータを修正
 */

import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';

config({ path: '.env.local' });

const prisma = new PrismaClient();

async function main() {
  const updatedParties = await prisma.party.updateMany({
    where: {
      isSoloSq: true,
      type: { not: 'rank' }
    },
    data: {
      rankRange: []
    }
  });

  const enforcedRequireFull = await prisma.party.updateMany({
    where: {
      isSoloSq: true,
      requireFull: false
    },
    data: {
      requireFull: true
    }
  });

  const updatedQueues = await prisma.soloSqMatchQueue.updateMany({
    where: {
      modeId: { not: 'rank' }
    },
    data: {
      rankRange: []
    }
  });

  console.log(`✅ Updated SoloSq parties (rank range cleared): ${updatedParties.count}`);
  console.log(`✅ Updated SoloSq parties (requireFull enforced): ${enforcedRequireFull.count}`);
  console.log(`✅ Updated SoloSq match queues: ${updatedQueues.count}`);
}

main()
  .catch((error) => {
    console.error('❌ Error fixing SoloSq rank ranges:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

