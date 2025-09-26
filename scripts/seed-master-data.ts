import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedMasterData() {
  console.log('🌱 マスターデータのシードを開始...');

  try {
    // 1. ゲームデータ
    console.log('📱 ゲームデータをシード中...');
    await prisma.game.createMany({
      data: [
        { id: "apex", name: "Apex Legends", short: "Apex", iconUrl: "/assets/icons/games/apex.png" },
        { id: "valorant", name: "VALORANT", short: "VALO", iconUrl: "/assets/icons/games/valorant.png" },
        { id: "ow2", name: "Overwatch 2", short: "OW2", iconUrl: "/assets/icons/games/ow2.png" },
        { id: "r6s", name: "Rainbow Six Siege", short: "R6S", iconUrl: "/assets/icons/games/r6s.png" },
        { id: "bf", name: "Battlefield", short: "BF", iconUrl: "/assets/icons/games/bf.png" },
        { id: "cod", name: "Call of Duty", short: "CoD", iconUrl: "/assets/icons/games/cod.png" },
        { id: "marvelrivals", name: "Marvel Rivals", short: "MR", iconUrl: "/assets/icons/games/marvelrivals.png" },
        { id: "fortnite", name: "Fortnite", short: "FN", iconUrl: "/assets/icons/games/fortnite.png" },
        { id: "csgo2", name: "CS:GO 2", short: "CS2", iconUrl: "/assets/icons/games/csgo2.png" }
      ],
      skipDuplicates: true
    });

    // 2. プランデータ
    console.log('💳 プランデータをシード中...');
    await prisma.plan.createMany({
      data: [
        { id: "FREE", name: "フリー", price: 0, features: ["基本機能"] },
        { id: "PRO", name: "プロ", price: 500, features: ["広告非表示", "検索優先表示", "バッジ付与"] }
      ],
      skipDuplicates: true
    });

    // 3. バッジデータ
    console.log('🏆 バッジデータをシード中...');
    await prisma.badge.createMany({
      data: [
        { id: "verified", name: "認証済み", icon: "/assets/icons/badges/verified.png" },
        { id: "founder", name: "創設者", icon: "/assets/icons/badges/founder.png" }
      ],
      skipDuplicates: true
    });

    // 4. VCツールデータ
    console.log('🎤 VCツールデータをシード中...');
    await prisma.vcTool.createMany({
      data: [
        { id: "discord", name: "Discord", iconUrl: "/assets/icons/vc/discord.png" },
        { id: "in_game", name: "ゲーム内", iconUrl: "/assets/icons/vc/ingame.png" },
        { id: "ps_party", name: "PS Party", iconUrl: "/assets/icons/vc/psparty.png" },
        { id: "switch", name: "Switch", iconUrl: "/assets/icons/vc/switch.png" },
        { id: "xbox_party", name: "Xbox Party", iconUrl: "/assets/icons/vc/xbox.png" },
        { id: "none", name: "なし", iconUrl: "/assets/icons/vc/other.png" }
      ],
      skipDuplicates: true
    });

    // 5. デバイスデータ
    console.log('🖥️ デバイスデータをシード中...');
    await prisma.device.createMany({
      data: [
        { id: "pc", name: "PC", iconUrl: "/assets/icons/devices/PC.png" },
        { id: "ps", name: "PS", iconUrl: "/assets/icons/devices/PS.png" },
        { id: "xbox", name: "Xbox", iconUrl: "/assets/icons/devices/Xbox.png" },
        { id: "switch", name: "Switch", iconUrl: "/assets/icons/devices/Switch.png" }
      ],
      skipDuplicates: true
    });

    // 6. 年齢グループデータ
    console.log('👥 年齢グループデータをシード中...');
    await prisma.ageGroup.createMany({
      data: [
        { id: "10s", name: "10代歓迎" },
        { id: "20s", name: "20代歓迎" },
        { id: "30s", name: "30代以上歓迎" },
        { id: "any", name: "誰でも歓迎" }
      ],
      skipDuplicates: true
    });

    // 7. パーティステータスデータ
    console.log('🎉 パーティステータスデータをシード中...');
    await prisma.partyStatus.createMany({
      data: [
        { id: "open", name: "募集中" },
        { id: "closed", name: "締切" },
        { id: "cancelled", name: "キャンセル" }
      ],
      skipDuplicates: true
    });

    // 8. パーティタイプデータ
    console.log('🎮 パーティタイプデータをシード中...');
    await prisma.partyType.createMany({
      data: [
        { id: "casual", name: "カジュアル" },
        { id: "rank", name: "ランク" },
        { id: "other", name: "その他" }
      ],
      skipDuplicates: true
    });

    // 9. ユーザーロールデータ
    console.log('👤 ユーザーロールデータをシード中...');
    await prisma.userRole.createMany({
      data: [
        { id: "user", name: "一般ユーザー" },
        { id: "mod", name: "モデレーター" },
        { id: "admin", name: "管理者" }
      ],
      skipDuplicates: true
    });

    // 10. 関係タイプデータ
    console.log('🤝 関係タイプデータをシード中...');
    await prisma.relationType.createMany({
      data: [
        { id: "friend", name: "友達" },
        { id: "blocked", name: "ブロック" },
        { id: "pending_sent", name: "申請中" },
        { id: "pending_received", name: "申請受信" }
      ],
      skipDuplicates: true
    });

    // 11. ユーザーステータスデータ
    console.log('📊 ユーザーステータスデータをシード中...');
    await prisma.userStatus.createMany({
      data: [
        { id: "active", name: "アクティブ" },
        { id: "inactive", name: "非アクティブ" },
        { id: "suspended", name: "一時停止" },
        { id: "banned", name: "永久停止" }
      ],
      skipDuplicates: true
    });

    // 12. ゲームモードデータ
    console.log('🎯 ゲームモードデータをシード中...');
    await prisma.gameMode.createMany({
      data: [
        { gameId: "apex", modes: [
          { id: "casual", name: "カジュアル" },
          { id: "rank", name: "ランク" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "valorant", modes: [
          { id: "casual", name: "アンレート" },
          { id: "rank", name: "コンペティティブ" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "ow2", modes: [
          { id: "casual", name: "クイック" },
          { id: "rank", name: "ライバル" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "r6s", modes: [
          { id: "casual", name: "カジュアル" },
          { id: "rank", name: "ランク" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "bf", modes: [
          { id: "casual", name: "コンクエスト" },
          { id: "rank", name: "ブレークスルー" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "cod", modes: [
          { id: "casual", name: "マルチプレイヤー" },
          { id: "rank", name: "ランク" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "marvelrivals", modes: [
          { id: "casual", name: "クイックマッチ" },
          { id: "rank", name: "ランク" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "fortnite", modes: [
          { id: "casual", name: "バトルロイヤル" },
          { id: "rank", name: "ランク" },
          { id: "other", name: "その他" }
        ]},
        { gameId: "csgo2", modes: [
          { id: "casual", name: "カジュアル" },
          { id: "rank", name: "コンペティティブ" },
          { id: "other", name: "その他" }
        ]}
      ],
      skipDuplicates: true
    });

    // 13. ゲーム最大メンバーデータ
    console.log('👥 ゲーム最大メンバーデータをシード中...');
    await prisma.gameMaxMembers.createMany({
      data: [
        { gameId: "apex", modes: [
          { modeId: "casual", maxMembers: 3 },
          { modeId: "rank", maxMembers: 3 },
          { modeId: "other", maxMembers: 3 }
        ]},
        { gameId: "valorant", modes: [
          { modeId: "casual", maxMembers: 5 },
          { modeId: "rank", maxMembers: 5 },
          { modeId: "other", maxMembers: 5 }
        ]},
        { gameId: "ow2", modes: [
          { modeId: "casual", maxMembers: 6 },
          { modeId: "rank", maxMembers: 6 },
          { modeId: "other", maxMembers: 6 }
        ]},
        { gameId: "r6s", modes: [
          { modeId: "casual", maxMembers: 5 },
          { modeId: "rank", maxMembers: 5 },
          { modeId: "other", maxMembers: 5 }
        ]},
        { gameId: "bf", modes: [
          { modeId: "casual", maxMembers: 4 },
          { modeId: "rank", maxMembers: 4 },
          { modeId: "other", maxMembers: 4 }
        ]},
        { gameId: "cod", modes: [
          { modeId: "casual", maxMembers: 6 },
          { modeId: "rank", maxMembers: 6 },
          { modeId: "other", maxMembers: 6 }
        ]},
        { gameId: "marvelrivals", modes: [
          { modeId: "casual", maxMembers: 6 },
          { modeId: "rank", maxMembers: 6 },
          { modeId: "other", maxMembers: 6 }
        ]},
        { gameId: "fortnite", modes: [
          { modeId: "casual", maxMembers: 4 },
          { modeId: "rank", maxMembers: 4 },
          { modeId: "other", maxMembers: 4 }
        ]},
        { gameId: "csgo2", modes: [
          { modeId: "casual", maxMembers: 5 },
          { modeId: "rank", maxMembers: 5 },
          { modeId: "other", maxMembers: 5 }
        ]}
      ],
      skipDuplicates: true
    });

    // 14. ゲームスタイルタグデータ
    console.log('🏷️ ゲームスタイルタグデータをシード中...');
    await prisma.gameStyleTags.createMany({
      data: [
        { gameId: "apex", styleTags: [
          { id: "killmove", name: "キルムーブ" },
          { id: "antimove", name: "アンチムーブ" },
          { id: "hide", name: "ハイド" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "valorant", styleTags: [
          { id: "tactical", name: "勝敗重視" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "ow2", styleTags: [
          { id: "dive", name: "ダイブ" },
          { id: "poke", name: "ポーク" },
          { id: "rush", name: "ラッシュ" },
          { id: "tactical", name: "勝敗重視" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "r6s", styleTags: [
          { id: "entry", name: "エントリー" },
          { id: "support", name: "サポート" },
          { id: "intel", name: "情報収集" },
          { id: "anchor", name: "アンカー" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "bf", styleTags: [
          { id: "assault", name: "アサルト" },
          { id: "sniper", name: "スナイパー" },
          { id: "support", name: "サポート" },
          { id: "engineer", name: "エンジニア" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "cod", styleTags: [
          { id: "aggressive", name: "アグレッシブ" },
          { id: "camping", name: "キャンプ" },
          { id: "objective", name: "オブジェクト重視" },
          { id: "sniper", name: "スナイパー" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "marvelrivals", styleTags: [
          { id: "vanguard", name: "ヴァンガード" },
          { id: "duelist", name: "デュエリスト" },
          { id: "strategist", name: "ストラテジスト" },
          { id: "teamplay", name: "チームプレイ" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "fortnite", styleTags: [
          { id: "aggressive", name: "アグレッシブ" },
          { id: "builder", name: "建築重視" },
          { id: "passive", name: "パッシブ" },
          { id: "creative", name: "クリエイティブ" },
          { id: "enjoy", name: "エンジョイ" }
        ]},
        { gameId: "csgo2", styleTags: [
          { id: "entry", name: "エントリー" },
          { id: "awper", name: "AWPer" },
          { id: "support", name: "サポート" },
          { id: "lurker", name: "ラーカー" },
          { id: "enjoy", name: "エンジョイ" }
        ]}
      ],
      skipDuplicates: true
    });

    // 15. ゲームランク情報データ
    console.log('🏆 ゲームランク情報データをシード中...');
    await prisma.gameRankInfo.createMany({
      data: [
        { gameId: "apex", ranks: [
          { id: "Rookie", name: "ルーキー", color: "#B87333" },
          { id: "Bronze", name: "ブロンズ", color: "#CD7F32" },
          { id: "Silver", name: "シルバー", color: "#C0C0C0" },
          { id: "Gold", name: "ゴールド", color: "#F59E0B" },
          { id: "Platinum", name: "プラチナ", color: "#00BFFF" },
          { id: "Diamond", name: "ダイヤ", color: "#3B82F6" },
          { id: "Master", name: "マスター", color: "#8B5CF6" },
          { id: "Predator", name: "プレデター", color: "#EF4444" }
        ]},
        { gameId: "valorant", ranks: [
          { id: "Iron", name: "アイアン", color: "#6B7280" },
          { id: "Bronze", name: "ブロンズ", color: "#CD7F32" },
          { id: "Silver", name: "シルバー", color: "#C0C0C0" },
          { id: "Gold", name: "ゴールド", color: "#F59E0B" },
          { id: "Platinum", name: "プラチナ", color: "#00BFFF" },
          { id: "Diamond", name: "ダイヤモンド", color: "#3B82F6" },
          { id: "Ascendant", name: "アセンダント", color: "#10B981" },
          { id: "Immortal", name: "イモータル", color: "#EC4899" },
          { id: "Radiant", name: "レディアント", color: "#F59E0B" }
        ]},
        { gameId: "ow2", ranks: [
          { id: "Bronze", name: "ブロンズ", color: "#CD7F32" },
          { id: "Silver", name: "シルバー", color: "#C0C0C0" },
          { id: "Gold", name: "ゴールド", color: "#F59E0B" },
          { id: "Platinum", name: "プラチナ", color: "#00BFFF" },
          { id: "Diamond", name: "ダイヤモンド", color: "#3B82F6" },
          { id: "Master", name: "マスター", color: "#8B5CF6" },
          { id: "Grandmaster", name: "グランドマスター", color: "#F97316" },
          { id: "Champion", name: "チャンピオン", color: "#EF4444" },
          { id: "Top 500", name: "トップ500", color: "#EF4444" }
        ]},
        { gameId: "r6s", ranks: [
          { id: "Copper", name: "コッパー", color: "#B87333" },
          { id: "Bronze", name: "ブロンズ", color: "#CD7F32" },
          { id: "Silver", name: "シルバー", color: "#C0C0C0" },
          { id: "Gold", name: "ゴールド", color: "#F59E0B" },
          { id: "Platinum", name: "プラチナ", color: "#10B981" },
          { id: "Emerald", name: "エメラルド", color: "#10B981" },
          { id: "Diamond", name: "ダイヤモンド", color: "#3B82F6" },
          { id: "Champion", name: "チャンピオン", color: "#EF4444" }
        ]}
      ],
      skipDuplicates: true
    });

    // 16. ロール定義データ
    console.log('🎭 ロール定義データをシード中...');
    await prisma.roleDefinition.createMany({
      data: [
        { gameId: "valorant", roles: [
          { id: "initiator", name: "イニシエーター", max: 5, iconType: "svg", displayOrder: 1 },
          { id: "duelist", name: "デュエリスト", max: 5, iconType: "svg", displayOrder: 2 },
          { id: "sentinel", name: "センチネル", max: 5, iconType: "svg", displayOrder: 3 },
          { id: "controller", name: "コントローラー", max: 5, iconType: "svg", displayOrder: 4 }
        ]},
        { gameId: "ow2", roles: [
          { id: "tank", name: "タンク", max: 1, iconType: "svg", displayOrder: 1 },
          { id: "damage", name: "ダメージ", max: 2, iconType: "svg", displayOrder: 2 },
          { id: "support", name: "サポート", max: 2, iconType: "svg", displayOrder: 3 }
        ]}
      ],
      skipDuplicates: true
    });

    console.log('✅ マスターデータのシードが完了しました！');
    console.log('📊 データベースに以下のデータが追加されました:');
    console.log('   - ゲーム: 9種類');
    console.log('   - プラン: 2種類');
    console.log('   - バッジ: 2種類');
    console.log('   - VCツール: 6種類');
    console.log('   - デバイス: 4種類');
    console.log('   - 年齢グループ: 4種類');
    console.log('   - パーティステータス: 3種類');
    console.log('   - パーティタイプ: 3種類');
    console.log('   - ユーザーロール: 3種類');
    console.log('   - 関係タイプ: 4種類');
    console.log('   - ユーザーステータス: 4種類');
    console.log('   - ゲームモード: 9ゲーム × 3モード');
    console.log('   - ゲーム最大メンバー: 9ゲーム × 3モード');
    console.log('   - ゲームスタイルタグ: 9ゲーム');
    console.log('   - ゲームランク情報: 4ゲーム');
    console.log('   - ロール定義: 2ゲーム');

  } catch (error) {
    console.error('❌ マスターデータのシード中にエラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプトが直接実行された場合のみ実行
if (require.main === module) {
  seedMasterData()
    .then(() => {
      console.log('🎉 シード処理が正常に完了しました！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 シード処理が失敗しました:', error);
      process.exit(1);
    });
}

export default seedMasterData;
