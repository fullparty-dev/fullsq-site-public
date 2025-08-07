import type { Game, RankTier, Plan, Badge, RoleDefinition, VcTool } from "@/types/schema";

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
  { id: "PS_PARTY", name: "PS Party", iconUrl: "/assets/icons/vc/psparty.png" },
  { id: "SWITCH", name: "Switch", iconUrl: "/assets/icons/vc/switch.png" },
  { id: "OTHER", name: "その他", iconUrl: "/assets/icons/vc/other.png" }
];