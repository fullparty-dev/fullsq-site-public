/**
 * ゲーム関連マスターデータの型定義
 */

export interface Device {
  id: string;
  name: string;
  iconUrl: string;
}

export interface VcTool {
  id: string;
  name: string;
  iconUrl: string;
}

export interface Game {
  id: string;
  name: string;
  short: string;
  iconUrl: string;
  requiresRoles: boolean;
  roleIconType: string | null;
  isDevelopment: boolean; // 開発中フラグ
}

export interface Rank {
  id: string;
  gameId: string;
  rankId: string;
  name: string;
  color: string;
  order: number;
}

export interface Role {
  id: string;
  gameId: string;
  roleId: string;
  name: string;
  displayOrder: number;
  iconType: string | null;
  iconUrl: string | null;
}

export interface GameModeInfo {
  id: string;
  gameId: string;
  modeId: string;
  name: string;
  displayOrder: number;
  requiresRankRange: boolean;
}

export interface MaxMembersRule {
  id: string;
  gameId: string;
  modeId: string;
  maxMembers: number;
  defaultMaxMembers: number | null;
}

export interface StyleTag {
  id: string;
  gameId: string;
  tagId: string;
  name: string;
  order: number;
}

export interface AgeGroup {
  id: string;
  name: string;
}

export interface GameMasterData {
  devices: Device[];
  vcTools: VcTool[];
  games: Game[];
  ranks: Rank[];
  roles: Role[];
  modes: GameModeInfo[];
  maxMembersRules: MaxMembersRule[];
  styleTags: StyleTag[];
  ageGroups: AgeGroup[];
}

