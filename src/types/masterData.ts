/**
 * マスターデータの正確な型定義
 * PrismaのJson型フィールドに対する型安全性を提供
 */

// ランク情報
export interface Rank {
  id: string;
  name: string;
  color: string;
  order?: number;
}

// ロール情報
export interface Role {
  id: string;
  name: string;
  displayOrder?: number;
  iconType?: 'material' | 'svg' | 'url';
  iconUrl?: string;
}

// プレイスタイルタグ
export interface StyleTag {
  id: string;
  name: string;
  order?: number;
}

// ゲームモード
export interface GameModeInfo {
  id: string;
  name: string;
}

// 最大メンバー数の設定
export interface GameMaxMembersMode {
  modeId: string;
  maxMembers: number;
}

// マスターデータの拡張型（Prismaの基本型 + Json型の詳細）
export interface GameRankInfoExtended {
  gameId: string;
  ranks: Rank[];
}

export interface RoleDefinitionExtended {
  gameId: string;
  roles: Role[];
}

export interface GameStyleTagsExtended {
  gameId: string;
  styleTags: StyleTag[];
}

export interface GameModeExtended {
  gameId: string;
  modes: GameModeInfo[];
}

export interface GameMaxMembersExtended {
  gameId: string;
  modes: GameMaxMembersMode[];
}

