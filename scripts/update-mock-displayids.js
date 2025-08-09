require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const { validateDisplayId } = require('../src/lib/validation/displayId.ts');

const prisma = new PrismaClient();

async function updateMockDisplayIds() {
  console.log('🔄 モックユーザーのdisplayIDを制約適合するように更新中...\n');

  try {
    // 現在のモックユーザーを取得
    const mockUsers = await prisma.user.findMany({
      where: {
        OR: [
          { displayID: 'P1' },
          { displayID: 'P2' }
        ]
      },
      select: {
        id: true,
        displayID: true,
        name: true
      }
    });

    console.log(`📋 更新対象のユーザー: ${mockUsers.length}人\n`);

    if (mockUsers.length === 0) {
      console.log('✅ 更新対象のユーザーが見つかりませんでした。');
      return;
    }

    // 新しいdisplayIDのマッピング
    const displayIdUpdates = [
      { 
        oldId: 'P1', 
        newId: 'player1',
        reason: '制約適合: 3文字以上、英数字のみ'
      },
      { 
        oldId: 'P2', 
        newId: 'player2',
        reason: '制約適合: 3文字以上、英数字のみ'
      }
    ];

    // 各更新案をバリデーション
    console.log('🧪 新しいdisplayIDのバリデーション...\n');
    for (const update of displayIdUpdates) {
      const validation = validateDisplayId(update.newId);
      console.log(`${update.oldId} → ${update.newId}`);
      console.log(`   バリデーション: ${validation.isValid ? '✅ 有効' : '❌ 無効'}`);
      if (!validation.isValid) {
        console.log(`   エラー: ${validation.error}`);
        throw new Error(`新しいdisplayID "${update.newId}" がバリデーションに失敗しました`);
      }
      console.log(`   理由: ${update.reason}\n`);
    }

    // データベース更新を実行
    console.log('💾 データベース更新を実行中...\n');
    
    for (const mockUser of mockUsers) {
      const update = displayIdUpdates.find(u => u.oldId === mockUser.displayID);
      if (!update) continue;

      console.log(`🔄 更新中: ${mockUser.name} (${mockUser.displayID} → ${update.newId})`);
      
      // 重複チェック
      const existingUser = await prisma.user.findFirst({
        where: {
          displayID: update.newId,
          id: { not: mockUser.id }
        }
      });

      if (existingUser) {
        console.log(`⚠️ displayID "${update.newId}" は既に使用されています - スキップ`);
        continue;
      }

      // 更新実行
      const updatedUser = await prisma.user.update({
        where: { id: mockUser.id },
        data: { displayID: update.newId },
        select: {
          id: true,
          displayID: true,
          name: true,
          updatedAt: true
        }
      });

      console.log(`✅ 更新完了: ${updatedUser.name}`);
      console.log(`   新しいdisplayID: ${updatedUser.displayID}`);
      console.log(`   更新日時: ${updatedUser.updatedAt.toISOString()}\n`);
    }

    // 更新結果を確認
    console.log('📊 更新結果の確認...\n');
    const updatedUsers = await prisma.user.findMany({
      where: {
        OR: [
          { displayID: 'player1' },
          { displayID: 'player2' }
        ]
      },
      select: {
        id: true,
        displayID: true,
        name: true,
        updatedAt: true
      },
      orderBy: { displayID: 'asc' }
    });

    console.log(`✅ 更新されたユーザー: ${updatedUsers.length}人`);
    updatedUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name}`);
      console.log(`   🆔 displayID: ${user.displayID}`);
      console.log(`   🔑 ID: ${user.id}`);
      console.log(`   🕐 更新日時: ${user.updatedAt.toLocaleString('ja-JP')}`);
      console.log('   ---');
    });

    console.log('\n🎉 displayID更新が完了しました！');
    console.log('📋 更新内容:');
    displayIdUpdates.forEach(update => {
      console.log(`  ${update.oldId} → ${update.newId}`);
    });

  } catch (error) {
    console.error('❌ displayID更新エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateMockDisplayIds();