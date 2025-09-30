import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 古いマスターデータから抽出したプレイスタイルデータ
const gameStyleTagsData = [
  {
    gameId: "apex",
    styleTags: [
      { id: "killmove", name: "キルムーブ" },
      { id: "antimove", name: "アンチムーブ" },
      { id: "hide", name: "ハイド" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "valorant",
    styleTags: [
      { id: "aggressive", name: "アグレッシブ" },
      { id: "tactical", name: "タクティカル" },
      { id: "supportive", name: "サポート重視" },
      { id: "lurker", name: "ラーカー" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "ow2",
    styleTags: [
      { id: "dive", name: "ダイブ" },
      { id: "poke", name: "ポーク" },
      { id: "rush", name: "ラッシュ" },
      { id: "defensive", name: "守備重視" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "r6s",
    styleTags: [
      { id: "entry", name: "エントリー" },
      { id: "support", name: "サポート" },
      { id: "intel", name: "情報収集" },
      { id: "anchor", name: "アンカー" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "bf",
    styleTags: [
      { id: "assault", name: "アサルト" },
      { id: "sniper", name: "スナイパー" },
      { id: "support", name: "サポート" },
      { id: "engineer", name: "エンジニア" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "cod",
    styleTags: [
      { id: "aggressive", name: "アグレッシブ" },
      { id: "camping", name: "キャンプ" },
      { id: "objective", name: "オブジェクト重視" },
      { id: "sniper", name: "スナイパー" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "marvelrivals",
    styleTags: [
      { id: "vanguard", name: "ヴァンガード" },
      { id: "duelist", name: "デュエリスト" },
      { id: "strategist", name: "ストラテジスト" },
      { id: "teamplay", name: "チームプレイ" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "fortnite",
    styleTags: [
      { id: "aggressive", name: "アグレッシブ" },
      { id: "builder", name: "建築重視" },
      { id: "passive", name: "パッシブ" },
      { id: "creative", name: "クリエイティブ" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  },
  {
    gameId: "csgo2",
    styleTags: [
      { id: "entry", name: "エントリー" },
      { id: "awper", name: "AWPer" },
      { id: "support", name: "サポート" },
      { id: "lurker", name: "ラーカー" },
      { id: "enjoy", name: "エンジョイ" }
    ]
  }
];

async function seedGameStyleTags() {
  try {
    console.log('🎮 プレイスタイルデータの投入を開始...');

    for (const gameData of gameStyleTagsData) {
      console.log(`📝 ${gameData.gameId} のプレイスタイルを投入中...`);
      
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
      
      console.log(`✅ ${gameData.gameId}: ${gameData.styleTags.length}個のプレイスタイルを投入完了`);
    }

    console.log('🎉 全てのプレイスタイルデータの投入が完了しました！');
    
    // 投入結果の確認
    const allGameStyleTags = await prisma.gameStyleTags.findMany();
    console.log('\n📊 投入結果:');
    allGameStyleTags.forEach(game => {
      console.log(`- ${game.gameId}: ${Array.isArray(game.styleTags) ? game.styleTags.length : 0}個のスタイル`);
    });

  } catch (error) {
    console.error('❌ プレイスタイルデータの投入に失敗しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
if (require.main === module) {
  seedGameStyleTags()
    .then(() => {
      console.log('✅ スクリプト実行完了');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ スクリプト実行エラー:', error);
      process.exit(1);
    });
}

export { seedGameStyleTags };
