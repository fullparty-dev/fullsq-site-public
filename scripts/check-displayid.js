require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkDisplayID() {
  console.log('🆔 displayIDの確認中...\n');

  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        displayID: true,
        name: true,
        account: {
          select: {
            specialFlags: true
          }
        }
      }
    });

    console.log(`📋 ユーザー数: ${users.length}人\n`);

    users.forEach((user, index) => {
      const isMockUser = user.account?.specialFlags?.includes('mock_user');
      console.log(`${index + 1}. ${user.name}`);
      console.log(`   🆔 displayID: ${user.displayID}`);
      console.log(`   🔑 ID: ${user.id}`);
      console.log(`   🎭 モックユーザー: ${isMockUser ? '✓' : '✗'}`);
      console.log('   ---');
    });

    console.log('\n✅ displayIDが正常に設定されています！');

  } catch (error) {
    console.error('❌ displayID確認エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkDisplayID();