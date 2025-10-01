import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Overwatch2とValorantのプレイスタイルを「勝敗重視」と「エンジョイ」の二択に変更
const updatedGameStyleTagsData = [
  {
    gameId: "ow2",
    styleTags: [
      { id: "competitive", name: "勝敗重視" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "valorant",
    styleTags: [
      { id: "competitive", name: "勝敗重視" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  }
];

async function updateOw2ValorantStyleTags() {
  try {
    console.log('🎮 Overwatch2とValorantのプレイスタイルを更新中...');

    for (const gameData of updatedGameStyleTagsData) {
      console.log(`📝 ${gameData.gameId} のプレイスタイルを更新中...`);
      
      await prisma.gameStyleTags.upsert({
        where: { gameId: gameData.gameId },
        update: {
          styleTags: gameData.styleTags
        },
        create: {
          gameId: gameData.gameId,
          styleTags: gameData.styleTags
        }
      });
      
      console.log(`✅ ${gameData.gameId}: ${gameData.styleTags.length}個のプレイスタイルに更新完了`);
      console.log(`   - ${gameData.styleTags.map(tag => tag.name).join(', ')}`);
    }

    console.log('🎉 Overwatch2とValorantのプレイスタイル更新が完了しました！');
    
    // 更新結果の確認
    const updatedGames = await prisma.gameStyleTags.findMany({
      where: {
        gameId: {
          in: ['ow2', 'valorant']
        }
      }
    });
    
    console.log('\n📊 更新結果:');
    updatedGames.forEach(game => {
      console.log(`- ${game.gameId}: ${Array.isArray(game.styleTags) ? game.styleTags.length : 0}個のスタイル`);
      if (Array.isArray(game.styleTags)) {
        game.styleTags.forEach((tag: any) => {
          console.log(`  - ${tag.name} (${tag.id})`);
        });
      }
    });

  } catch (error) {
    console.error('❌ プレイスタイルの更新に失敗しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
if (require.main === module) {
  updateOw2ValorantStyleTags()
    .then(() => {
      console.log('✅ スクリプト実行完了');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ スクリプト実行エラー:', error);
      process.exit(1);
    });
}

export { updateOw2ValorantStyleTags };
