import type { Game, Plan, Badge, RoleDefinition, VcTool, GameMode, GameRankInfo, GameMaxMembers, GameStyleTags, Device, AgeGroup, PartyStatus, PartyType, UserRole, RelationType, UserStatus } from "@/types/schema";
import { COLORS } from './colors';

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

// ゲーム別ランク情報
export const GAME_RANK_INFO: GameRankInfo[] = [
  {
    gameId: "apex",
    ranks: [
      { id: "Rookie", name: "ルーキー", color: COLORS.ranks.rookie },
      { id: "Bronze", name: "ブロンズ", color: COLORS.ranks.bronze },
      { id: "Silver", name: "シルバー", color: COLORS.ranks.silver },
      { id: "Gold", name: "ゴールド", color: COLORS.ranks.gold },
      { id: "Platinum", name: "プラチナ", color: COLORS.ranks.platinum },
      { id: "Diamond", name: "ダイヤ", color: COLORS.ranks.diamond },
      { id: "Master", name: "マスター", color: COLORS.ranks.master },
      { id: "Predator", name: "プレデター", color: COLORS.ranks.predator }
    ]
  },
  {
    gameId: "valorant",
    ranks: [
      { id: "Iron", name: "アイアン", color: COLORS.ranks.iron },
      { id: "Bronze", name: "ブロンズ", color: COLORS.ranks.bronze },
      { id: "Silver", name: "シルバー", color: COLORS.ranks.silver },
      { id: "Gold", name: "ゴールド", color: COLORS.ranks.gold },
      { id: "Platinum", name: "プラチナ", color: COLORS.ranks.platinum },
      { id: "Diamond", name: "ダイヤモンド", color: COLORS.ranks.diamond },
      { id: "Ascendant", name: "アセンダント", color: COLORS.ranks.ascendant },
      { id: "Immortal", name: "イモータル", color: COLORS.ranks.immortal },
      { id: "Radiant", name: "レディアント", color: COLORS.ranks.radiant }
    ]
  },
  {
    gameId: "ow2",
    ranks: [
      { id: "Bronze", name: "ブロンズ", color: COLORS.ranks.bronze },
      { id: "Silver", name: "シルバー", color: COLORS.ranks.silver },
      { id: "Gold", name: "ゴールド", color: COLORS.ranks.gold },
      { id: "Platinum", name: "プラチナ", color: COLORS.ranks.platinum },
      { id: "Diamond", name: "ダイヤモンド", color: COLORS.ranks.diamond },
      { id: "Master", name: "マスター", color: COLORS.ranks.master },
      { id: "Grandmaster", name: "グランドマスター", color: COLORS.ranks.grandmaster },
      { id: "Top 500", name: "トップ500", color: COLORS.ranks.top500 }
    ]
  },
  {
    gameId: "r6s",
    ranks: [
      { id: "Copper", name: "コッパー", color: COLORS.ranks.copper },
      { id: "Bronze", name: "ブロンズ", color: COLORS.ranks.bronze },
      { id: "Silver", name: "シルバー", color: COLORS.ranks.silver },
      { id: "Gold", name: "ゴールド", color: COLORS.ranks.gold },
      { id: "Platinum", name: "プラチナ", color: COLORS.ranks.platinum },
      { id: "Emerald", name: "エメラルド", color: COLORS.ranks.emerald },
      { id: "Diamond", name: "ダイヤモンド", color: COLORS.ranks.diamond },
      { id: "Champion", name: "チャンピオン", color: COLORS.ranks.champion }
    ]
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

// プロフィール編集用（ゲーム内VCを除外）
export const PROFILE_VC_TOOLS: VcTool[] = [
  { id: "discord", name: "Discord", iconUrl: "/assets/icons/vc/discord.png" },
  { id: "ps_party", name: "PlayStation Party", iconUrl: "/assets/icons/vc/psparty.png" },
  { id: "switch", name: "Nintendo Switch", iconUrl: "/assets/icons/vc/switch.png" },
  { id: "xbox", name: "Xbox Live", iconUrl: "/assets/icons/vc/xbox.png" }
];

// ゲームごと・モードごとの最大人数設定
export const GAME_MAX_MEMBERS: GameMaxMembers[] = [
  {
    gameId: "apex",
    modes: [
      { modeId: "casual", maxMembers: 3 },
      { modeId: "rank", maxMembers: 3 },
      { modeId: "other", maxMembers: 6 }
    ]
  },
  {
    gameId: "valorant",
    modes: [
      { modeId: "unrated", maxMembers: 5 },
      { modeId: "competitive", maxMembers: 5 },
      { modeId: "swiftplay", maxMembers: 5 },
      { modeId: "spikerush", maxMembers: 5 },
      { modeId: "custom", maxMembers: 10 },
      { modeId: "other", maxMembers: 10 }
    ]
  },
  {
    gameId: "ow2",
    modes: [
      { modeId: "quickplay", maxMembers: 6 },
      { modeId: "competitive", maxMembers: 6 },
      { modeId: "arcade", maxMembers: 6 },
      { modeId: "custom", maxMembers: 12 },
      { modeId: "other", maxMembers: 12 }
    ]
  },
  {
    gameId: "r6s",
    modes: [
      { modeId: "casual", maxMembers: 5 },
      { modeId: "rank", maxMembers: 5 },
      { modeId: "event", maxMembers: 5 },
      { modeId: "custom", maxMembers: 10 },
      { modeId: "other", maxMembers: 10 }
    ]
  },
  {
    gameId: "bf",
    modes: [
      { modeId: "conquest", maxMembers: 4 },
      { modeId: "breakthrough", maxMembers: 4 },
      { modeId: "portal", maxMembers: 4 },
      { modeId: "other", maxMembers: 8 }
    ]
  },
  {
    gameId: "cod",
    modes: [
      { modeId: "multiplayer", maxMembers: 6 },
      { modeId: "warzone", maxMembers: 4 },
      { modeId: "zombies", maxMembers: 4 },
      { modeId: "rank", maxMembers: 6 },
      { modeId: "other", maxMembers: 8 }
    ]
  },
  {
    gameId: "marvelrivals",
    modes: [
      { modeId: "quickmatch", maxMembers: 6 },
      { modeId: "rank", maxMembers: 6 },
      { modeId: "custom", maxMembers: 12 },
      { modeId: "other", maxMembers: 12 }
    ]
  },
  {
    gameId: "fortnite",
    modes: [
      { modeId: "br", maxMembers: 4 },
      { modeId: "zerobuild", maxMembers: 4 },
      { modeId: "creative", maxMembers: 16 },
      { modeId: "rank", maxMembers: 4 },
      { modeId: "other", maxMembers: 16 }
    ]
  },
  {
    gameId: "csgo2",
    modes: [
      { modeId: "casual", maxMembers: 5 },
      { modeId: "competitive", maxMembers: 5 },
      { modeId: "deathmatch", maxMembers: 10 },
      { modeId: "wingman", maxMembers: 2 },
      { modeId: "custom", maxMembers: 10 },
      { modeId: "other", maxMembers: 10 }
    ]
  }
];

// デバイスの選択肢
export const ALL_DEVICES: Device[] = [
  { id: "PC", name: "PC", iconUrl: "/assets/icons/devices/PC.png" },
  { id: "PS", name: "PS", iconUrl: "/assets/icons/devices/PS.png" },
  { id: "XBOX", name: "Xbox", iconUrl: "/assets/icons/devices/Xbox.png" },
  { id: "SWITCH", name: "Switch", iconUrl: "/assets/icons/devices/Switch.png" }
];

// ゲームごとのスタイルタグ定義
export const GAME_PLAY_STYLES: GameStyleTags[] = [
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

// 年齢スタンスの選択肢
export const ALL_AGE_STANCES: AgeGroup[] = [
  { id: "10s", name: "10代歓迎" },
  { id: "20s", name: "20代歓迎" },
  { id: "30s", name: "30代以上歓迎" },
  { id: "any", name: "誰でも歓迎" }
];

// パーティ状態の選択肢
export const ALL_PARTY_STATUSES: PartyStatus[] = [
  { id: "open", name: "募集中" },
  { id: "closed", name: "締切" },
  { id: "cancelled", name: "キャンセル" }
];

// パーティ状態の定数
export const PARTY_STATUS_OPEN = 'open' as const;
export const PARTY_STATUS_CLOSED = 'closed' as const;
export const PARTY_STATUS_CANCELLED = 'cancelled' as const;

// パーティタイプの選択肢
export const ALL_PARTY_TYPES: PartyType[] = [
  { id: "casual", name: "カジュアル" },
  { id: "rank", name: "ランク" },
  { id: "other", name: "その他" }
];

// ユーザーロールの選択肢
export const ALL_USER_ROLES: UserRole[] = [
  { id: "user", name: "一般ユーザー" },
  { id: "mod", name: "モデレーター" },
  { id: "admin", name: "管理者" }
];

// 友達関係タイプの選択肢
export const ALL_RELATION_TYPES: RelationType[] = [
  { id: "friend", name: "友達" },
  { id: "blocked", name: "ブロック" },
  { id: "pending_sent", name: "申請中" },
  { id: "pending_received", name: "申請受信" }
];

// ユーザー状態の選択肢
export const ALL_USER_STATUSES: UserStatus[] = [
  { id: "active", name: "アクティブ" },
  { id: "inactive", name: "非アクティブ" },
  { id: "suspended", name: "一時停止" },
  { id: "banned", name: "永久停止" }
];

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