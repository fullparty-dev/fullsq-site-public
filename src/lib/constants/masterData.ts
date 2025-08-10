import type { Game, RankTier, Plan, Badge, RoleDefinition, VcTool, GameMode, GameRankInfo } from "@/types/schema";

export const ALL_GAMES: Game[] = [
  {
    id: "apex",
    name: "Apex Legends",
    short: "Apex",
    iconUrl: "/assets/icons/games/apex.png"
  },
  {
    id: "valorant",
    name: "VALORANT",
    short: "VALO",
    iconUrl: "/assets/icons/games/valorant.png"
  },
  {
    id: "ow2",
    name: "Overwatch 2",
    short: "OW2",
    iconUrl: "/assets/icons/games/ow2.png"
  },
  {
    id: "r6s",
    name: "Rainbow Six Siege",
    short: "R6S",
    iconUrl: "/assets/icons/games/r6s.png"
  },
  {
    id: "bf",
    name: "Battlefield",
    short: "BF",
    iconUrl: "/assets/icons/games/bf.png"
  },
  {
    id: "cod",
    name: "Call of Duty",
    short: "CoD",
    iconUrl: "/assets/icons/games/cod.png"
  },
  {
    id: "marvelrivals",
    name: "Marvel Rivals",
    short: "MR",
    iconUrl: "/assets/icons/games/marvelrivals.png"
  },
  {
    id: "fortnite",
    name: "Fortnite",
    short: "FN",
    iconUrl: "/assets/icons/games/fortnite.png"
  },
  {
    id: "csgo2",
    name: "CS:GO 2",
    short: "CS2",
    iconUrl: "/assets/icons/games/csgo2.png"
  }
];

export const ALL_RANK_TIERS: RankTier[] = [
  {
    gameId: "apex",
    tiers: ["Rookie", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Predator"]
  },
  {
    gameId: "valorant",
    tiers: ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Ascendant", "Immortal", "Radiant"]
  },
  {
    gameId: "ow2",
    tiers: ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Grandmaster", "Top 500"]
  },
  {
    gameId: "r6s",
    tiers: ["Copper", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond", "Champion"]
  }
];

// Apex Legends専用のランク配列
export const APEX_RANK_TIERS = ["Rookie", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Predator"];

// Apex Legends専用のランク情報（カラー含む）
export const APEX_RANK_INFO = [
  { id: "Rookie", name: "ルーキー", color: "#8B4513" },
  { id: "Bronze", name: "ブロンズ", color: "#CD7F32" },
  { id: "Silver", name: "シルバー", color: "#C0C0C0" },
  { id: "Gold", name: "ゴールド", color: "#FFD700" },
  { id: "Platinum", name: "プラチナ", color: "#40E0D0" },
  { id: "Diamond", name: "ダイヤ", color: "#0066CC" },
  { id: "Master", name: "マスター", color: "#8A2BE2" },
  { id: "Predator", name: "プレデター", color: "#DC143C" }
];

// ゲーム別ランク情報（将来的に他のゲームも追加可能）
export const GAME_RANK_INFO: GameRankInfo[] = [
  {
    gameId: "apex",
    ranks: APEX_RANK_INFO
  }
];

export const ALL_PLANS: Plan[] = [
  {
    id: "FREE",
    name: "フリー",
    price: 0,
    features: ["基本機能"]
  },
  {
    id: "PRO",
    name: "プロ",
    price: 500,
    features: ["広告非表示", "検索優先表示", "バッジ付与"]
  }
];

export const ALL_BADGES: Badge[] = [
  {
    id: "verified",
    name: "認証済み",
    icon: "/assets/icons/badges/verified.png"
  },
  {
    id: "founder",
    name: "創設者",
    icon: "/assets/icons/badges/founder.png"
  }
];

export const ALL_ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    gameId: "apex",
    roles: [
      { id: "igl", name: "IGL", max: 1 },
      { id: "entry", name: "エントリー", max: 2 },
      { id: "cover", name: "カバー", max: 2 }
    ]
  },
  {
    gameId: "valorant",
    roles: [
      { id: "duelist", name: "デュエリスト", max: 5 },
      { id: "initiator", name: "イニシエーター", max: 5 },
      { id: "sentinel", name: "センチネル", max: 5 },
      { id: "controller", name: "コントローラー", max: 5 }
    ]
  },
  {
    gameId: "ow2",
    roles: [
      { id: "tank", name: "タンク", max: 1 },
      { id: "damage", name: "ダメージ", max: 2 },
      { id: "support", name: "サポート", max: 2 }
    ]
  },
  {
    gameId: "r6s",
    roles: [
      { id: "entry", name: "エントリー", max: 2 },
      { id: "support", name: "サポート", max: 2 },
      { id: "intel", name: "情報役", max: 1 }
    ]
  }
];
export const ALL_VC_TOOLS: VcTool[] = [
  { id: "DISCORD", name: "Discord", iconUrl: "/assets/icons/vc/discord.png" },
  { id: "IN_GAME", name: "ゲーム内", iconUrl: "/assets/icons/vc/ingame.png" },
  { id: "PS_PARTY", name: "PS Party", iconUrl: "/assets/icons/vc/psparty.png" },
  { id: "SWITCH", name: "Switch", iconUrl: "/assets/icons/vc/switch.png" },
  { id: "NONE", name: "なし", iconUrl: "/assets/icons/vc/other.png" }
];

// 募集人数の選択肢
export const PARTY_MEMBER_COUNTS = [
  { value: 1, label: "1人" },
  { value: 2, label: "2人" },
  { value: 3, label: "3人" }
] as const;

// デバイスの選択肢
export const ALL_DEVICES = [
  { id: "PC", name: "PC", iconUrl: "/assets/icons/devices/PC.png" },
  { id: "PS", name: "PlayStation", iconUrl: "/assets/icons/devices/PS.png" },
  { id: "XBOX", name: "Xbox", iconUrl: "/assets/icons/devices/Xbox.png" },
  { id: "SWITCH", name: "Switch", iconUrl: "/assets/icons/devices/Switch.png" }
] as const;

// プレイスタイルの選択肢
export const ALL_PLAY_STYLES = [
  { id: "killmove", name: "キルムーブ" },
  { id: "antimove", name: "アンチムーブ" },
  { id: "hide", name: "ハイド" },
  { id: "enjoy", name: "エンジョイ" }
] as const;

// 年齢スタンスの選択肢
export const ALL_AGE_STANCES = [
  { id: "10s", name: "10代歓迎" },
  { id: "20s", name: "20代歓迎" },
  { id: "30s", name: "30代以上歓迎" },
  { id: "any", name: "誰でも歓迎" }
] as const;

// ゲームごとのモード一覧
export const ALL_GAME_MODES: GameMode[] = [
  {
    gameId: "apex",
    modes: [
      { id: "casual", name: "カジュアル" },
      { id: "rank", name: "ランク" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "valorant",
    modes: [
      { id: "unrated", name: "アンレート" },
      { id: "competitive", name: "コンペティティブ" },
      { id: "swiftplay", name: "スイフトプレイ" },
      { id: "spikerush", name: "スパイクラッシュ" },
      { id: "custom", name: "カスタム" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "ow2",
    modes: [
      { id: "quickplay", name: "クイックプレイ" },
      { id: "competitive", name: "ランク" },
      { id: "arcade", name: "アーケード" },
      { id: "custom", name: "カスタム" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "r6s",
    modes: [
      { id: "casual", name: "カジュアル" },
      { id: "rank", name: "ランク" },
      { id: "event", name: "イベント" },
      { id: "custom", name: "カスタム" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "bf",
    modes: [
      { id: "conquest", name: "コンクエスト" },
      { id: "breakthrough", name: "ブレークスルー" },
      { id: "portal", name: "ポータル" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "cod",
    modes: [
      { id: "multiplayer", name: "マルチプレイヤー" },
      { id: "warzone", name: "バトルロイヤル" },
      { id: "zombies", name: "ゾンビ" },
      { id: "rank", name: "ランク" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "marvelrivals",
    modes: [
      { id: "quickmatch", name: "クイックマッチ" },
      { id: "rank", name: "ランク" },
      { id: "custom", name: "カスタム" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "fortnite",
    modes: [
      { id: "br", name: "バトルロイヤル" },
      { id: "zerobuild", name: "ゼロビルド" },
      { id: "creative", name: "クリエイティブ" },
      { id: "rank", name: "ランク" },
      { id: "other", name: "その他" }
    ]
  },
  {
    gameId: "csgo2",
    modes: [
      { id: "casual", name: "カジュアル" },
      { id: "competitive", name: "コンペティティブ" },
      { id: "deathmatch", name: "デスマッチ" },
      { id: "wingman", name: "ウィングマン" },
      { id: "custom", name: "カスタム" },
      { id: "other", name: "その他" }
    ]
  }
];