require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const { validateDisplayId } = require('../src/lib/validation/displayId.ts');

const prisma = new PrismaClient();

async function validateUpdatedDisplayIds() {
  console.log('🧪 更新されたdisplayIDのバリデーション確認...\n');

  try {
    // 全ユーザーのdisplayIDを取得
    const users = await prisma.user.findMany({
      select: {
        id: true,
        displayID: true,
        name: true
      },
      orderBy: { displayID: 'asc' }
    });

    console.log(`📋 検証対象: ${users.length}人のユーザー\n`);

    let validCount = 0;
    let invalidCount = 0;

    for (const user of users) {
      console.log(`🔍 検証中: ${user.name} (displayID: ${user.displayID})`);
      
      const validation = validateDisplayId(user.displayID);
      
      if (validation.isValid) {
        console.log(`   ✅ 有効 - 制約を満たしています`);
        validCount++;
      } else {
        console.log(`   ❌ 無効 - ${validation.error}`);
        invalidCount++;
      }
      console.log('');
    }

    console.log('📊 バリデーション結果:');
    console.log(`   ✅ 有効: ${validCount}人`);
    console.log(`   ❌ 無効: ${invalidCount}人`);
    console.log(`   📝 合計: ${users.length}人\n`);

    if (invalidCount === 0) {
      console.log('🎉 全てのdisplayIDが制約を満たしています！');
    } else {
      console.log(`⚠️ ${invalidCount}人のdisplayIDが制約に違反しています。`);
    }

    // 具体的な制約チェック
    console.log('\n🔍 具体的な制約チェック:');
    
    const constraints = [
      { 
        name: '長さ制約 (3-20文字)',
        check: (id) => id.length >= 3 && id.length <= 20
      },
      { 
        name: '文字種制約 (英数字._-のみ)',
        check: (id) => /^[a-zA-Z0-9._-]+$/.test(id)
      },
      { 
        name: '先頭制約 (._で開始禁止)',
        check: (id) => !/^[._]/.test(id)
      },
      { 
        name: '末尾制約 (._で終了禁止)',
        check: (id) => !/[._]$/.test(id)
      },
      { 
        name: '連続制約 (特殊文字連続禁止)',
        check: (id) => !/[._-]{2,}/.test(id)
      },
      { 
        name: '数字のみ禁止',
        check: (id) => !/^\d+$/.test(id)
      }
    ];

    for (const constraint of constraints) {
      console.log(`\n${constraint.name}:`);
      
      for (const user of users) {
        const passes = constraint.check(user.displayID);
        console.log(`   ${user.displayID}: ${passes ? '✅' : '❌'}`);
      }
    }

  } catch (error) {
    console.error('❌ バリデーション確認エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

validateUpdatedDisplayIds();