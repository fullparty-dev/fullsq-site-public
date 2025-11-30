/* ----------------------------- フロントエンド専用型定義 ----------------------------- */
// 注意: 基本的なエンティティ型（User, Party等）はPrisma型を直接使用
// ここではフロントエンド専用の拡張型と変換関数のみを定義

import type { Party, UserGameProfile } from '@prisma/client';

/* ----------------------------- APIレスポンス拡張型 ----------------------------- */
// APIから返されるUserGameProfile（gameIds/vcIdsが変換済み）
export type UserGameProfileWithIds = UserGameProfile & {
  gameIds?: Record<string, string>;
  vcIds?: Record<string, string>;
};

/* ----------------------------- 型変換ヘルパー ----------------------------- */
// Prismaの型からDate型をstring型に変換する型
export type ConvertDatesToStrings<T> = {
  [K in keyof T]: T[K] extends Date | null 
    ? string | null 
    : T[K] extends Date 
      ? string 
      : T[K];
};

// フロントエンド用のParty型（Date型がstring型に変換されている）
export type PartyWithStringDates = Omit<ConvertDatesToStrings<Party>, 'partyStatus' | 'recruitmentStatus' | 'startAt' | 'createdAt' | 'updatedAt' | 'ageGroup' | 'roles'> & {
  host: {
    id: string;
    name: string;
    displayID: string;
    avatarUrl?: string;
  };
  members: Array<{
    id: string;
    userId: string;
    joinedAt: string;
    leftAt?: string | null;
    roles?: string[];
    isCompanion?: boolean;
    companionIndex?: number | null;
    representativeMemberId?: string | null;
    user: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
      gameProfile?: {
        gameIds: Record<string, string>;
        vcIds: Record<string, string>;
      } | null;
    };
  }>;
  memberCount: number;
  partyStatus: 'open' | 'closed';
  recruitmentStatus: 'available' | 'full';
  startAt: string;
  createdAt: string;
  updatedAt: string;
  ageGroup?: string;
  roles?: string[];
  isSoloSq?: boolean;
  establishedAt?: string | null;
};

/* ----------------------------- パーティ関連 ----------------------------- */
// パーティ状態
export const PARTY_STATUS = ['open', 'closed'] as const;
export type PartyStatus = typeof PARTY_STATUS[number];

// 募集状況
export const RECRUITMENT_STATUS = ['available', 'full'] as const;
export type RecruitmentStatus = typeof RECRUITMENT_STATUS[number];

// 終了理由（パーティ終了の理由）
export const TERMINATION_REASON = ['ended', 'cancelled', 'disbanded', 'auto_cleanup'] as const;
export type TerminationReason = typeof TERMINATION_REASON[number];

/* ----------------------------- フロントエンド表示用拡張型 ----------------------------- */
// マッチ履歴表示用
export type MatchHistoryItem = {
  id: string;
  partyId: string;
  userId: string;
  gameTitle: string;
  startAt: string;
  endedAt: string;
  createdAt: string;
  party?: {
    id: string;
    hostId: string;
    members: Array<{
      id: string;
      userId: string;
      joinedAt: string;
      leftAt?: string;
      isCompanion?: boolean;
      companionIndex?: number | null;
      representativeMemberId?: string | null;
      user: {
        id: string;
        name: string;
        displayID: string;
        avatarUrl?: string;
      };
    }>;
  };
};

// APIレスポンス型
export type MatchHistoryResponse = {
  matchHistory: MatchHistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

/* ----------------------------- 通知関連 ----------------------------- */
// 通知優先度
export enum NotificationPriority {
  LOW = 1,
  NORMAL = 2,
  HIGH = 3,
  URGENT = 4
}

/* ----------------------------- フロントエンド専用型 ----------------------------- */
// パーティステータス状態
export type PartyStatusState = {
  partyId: string;
  status: 'open' | 'closed';
  recruitmentStatus: 'available' | 'full';
  memberCount: number;
  maxMembers: number;
  isHost: boolean;
  isMember: boolean;
  isParticipating: boolean; // パーティに参加中かどうか
  canJoin: boolean;
  canLeave: boolean;
  canStart: boolean;
  canEnd: boolean;
  canDisband: boolean;
  lastUpdated: string;
};

// パーティステータスフックの戻り値
export type UsePartyStatusReturn = {
  status: PartyStatusState | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<PartyStatusState>;
  refetch: () => Promise<PartyStatusState>; // refreshのエイリアス
  updateStatus: (updates: Partial<PartyStatusState>) => void;
};

// パーティリストのプロパティ
export type PartyListProps = {
  currentUserId?: string;
  parties: Array<{
    id: string;
    gameTitle: string;
    hostId: string;
    host: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
    };
    members: Array<{
      id: string;
      userId: string;
      user: {
        id: string;
        name: string;
        displayID: string;
        avatarUrl?: string;
      };
    }>;
    partyStatus: 'open' | 'closed';
    recruitmentStatus: 'available' | 'full';
    memberCount: number;
    maxMembers: number;
    startAt: string;
    message: string;
    vcTool: string;
    acceptedDevices: string[];
    rankRange: string[];
    styleTags: string[];
    ageGroup?: string | undefined;
    roles?: string[] | undefined;
    requireFull?: boolean;
    isSoloSq?: boolean;
  }>;
  loading?: boolean;
  error?: string;
  onPartyClick?: (partyId: string) => void;
  onJoinParty?: (partyId: string) => void;
  onLeaveParty?: (partyId: string) => void;
};

// パーティ待機カードのプロパティ
export type PartyWaitingCardProps = {
  party: {
    id: string;
    gameTitle: string;
    hostId: string;
    host: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
    };
    members: Array<{
      id: string;
      userId: string;
      user: {
        id: string;
        name: string;
        displayID: string;
        avatarUrl?: string;
      };
    }>;
    partyStatus: 'open' | 'closed';
    recruitmentStatus: 'available' | 'full';
    memberCount: number;
    maxMembers: number;
    startAt: string;
    message: string;
    vcTool: string;
    acceptedDevices: string[];
    rankRange: string[];
    styleTags: string[];
    ageGroup?: string;
    roles?: string[];
    requireFull?: boolean;
  };
  onJoinParty?: (partyId: string) => void;
  onLeaveParty?: () => void;
  onStartParty?: (partyId: string) => void;
  onEndParty?: (partyId: string) => void;
  onDisbandParty?: (partyId: string) => void;
};

// パーティステータスマネージャーのプロパティ
export type PartyStatusManagerProps = {
  partyId: string;
  onStatusChange?: (status: PartyStatusState) => void;
  onError?: (error: string) => void;
};

// パーティカードのプロパティ
export type PartyCardProps = {
  party: {
    id: string;
    gameTitle: string;
    hostId: string;
    host: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
    };
    members: Array<{
      id: string;
      userId: string;
      roles?: string[];
      isCompanion?: boolean;
      companionIndex?: number | null;
      representativeMemberId?: string | null;
      user: {
        id: string;
        name: string;
        displayID: string;
        avatarUrl?: string;
      };
    }>;
    partyStatus: 'open' | 'closed';
    recruitmentStatus: 'available' | 'full';
    memberCount: number;
    maxMembers: number;
    startAt: string;
    message: string;
    vcTool: string;
    acceptedDevices: string[];
    rankRange: string[];
    styleTags: string[];
    ageGroup?: string | undefined;
    roles?: string[] | undefined;
    requireFull?: boolean;
    isSoloSq?: boolean;
  };
  onJoinParty?: (partyId: string) => void;
  onLeaveParty?: (partyId: string) => void;
  onPartyClick?: (partyId: string) => void;
};

// パーティ評価モーダルのプロパティ
export type PartyEvaluationModalProps = {
  partyId: string;
  party?: PartyWithStringDates;
  onClose: () => void;
  onEvaluationComplete?: () => void | Promise<void>;
};

// パーティフックのオプション
export type UsePartiesOptions = {
  gameTitle?: string;
  status?: 'open' | 'closed';
  recruitmentStatus?: 'available' | 'full';
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'startAt' | 'memberCount';
  sortOrder?: 'asc' | 'desc';
};

/* ----------------------------- フロントエンド専用変換関数 ----------------------------- */
// ナビゲーター判定
export function isNavigatorStandalone(navigator: Navigator): navigator is Navigator & { standalone: boolean } {
  return 'standalone' in navigator;
}

// 文字列またはnull判定
export function isStringOrNull(value: unknown): value is string | null {
  return typeof value === 'string' || value === null;
}

// UserGameId配列からRecord型に変換
// gameIdをマスターデータの形式に正規化（小文字の場合は大文字に変換）
export function convertGameIdsToRecord(gameIds?: Array<{ gameId: string; value: string }>): Record<string, string> {
  if (!gameIds || !Array.isArray(gameIds)) return {};
  
  // ゲームIDのマッピング（小文字→マスターデータ形式）
  // 注意: 全てのゲームIDを網羅的に定義する必要がある
  const gameIdMapping: Record<string, string> = {
    'apex': 'Apex',
    'valorant': 'VALO',
    'ow2': 'OW2',
    // その他のゲームは小文字のままの可能性があるので、既存のIDはそのまま使用
  };
  
  return Object.fromEntries(
    gameIds.map(item => {
      const lowerCaseId = item.gameId.toLowerCase();
      // マッピングがあれば変換、なければ元のIDを使用（既に大文字の可能性も考慮）
      const normalizedGameId = gameIdMapping[lowerCaseId] || item.gameId;
      return [normalizedGameId, item.value];
    })
  );
}

// UserVcId配列からRecord型に変換
export function convertVcIdsToRecord(vcIds?: Array<{ vcToolId: string; value: string }>): Record<string, string> {
  if (!vcIds || !Array.isArray(vcIds)) return {};
  return Object.fromEntries(vcIds.map(item => [item.vcToolId, item.value]));
}