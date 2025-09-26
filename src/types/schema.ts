/** 
 * FullSq 型定義集（v2.0 - リファクタ版）
 * エンジニア共有用：バックエンド／フロント双方で使用可能な基盤スキーマ
 * 備考：Supabase Authは別管理前提。createdAt/updatedAtはISO文字列形式。
 */

/* ----------------------------- 定数定義 ----------------------------- */
// 全ての定数定義はマスターデータAPIに移行しました（masterData.tsは削除済み）

// 標準的なデバイスID（小文字統一）
export const STANDARD_DEVICE_IDS = ['pc', 'ps', 'xbox', 'switch'] as const;

// 標準的なVCツールID（小文字統一）
export const STANDARD_VC_TOOL_IDS = ['discord', 'in_game', 'ps_party', 'xbox_party', 'switch', 'none'] as const;

// アカウントステータス
export const ACCOUNT_STATUS = ['active', 'suspended', 'banned', 'pending'] as const;

// パーティステータス
export const PARTY_STATUS = ['open', 'full', 'started', 'ended', 'cancelled'] as const;

/* ----------------------------- ユーザー基本情報 ----------------------------- */
export type User = {
  id: string; // ユーザーの一意識別子（Supabase UID）
  email: string; // メールアドレス
  displayID: string; // 表示ID
  name: string; // ユーザー名
  avatarUrl?: string; // アバター画像のURL（任意）
  bannerUrl?: string; // バナー画像のURL（任意）
  bio?: string; // ユーザー自己紹介文（任意）
  clipUrl?: string; // ゲームクリップの代表URL（任意）
  devices: string[]; // 利用しているデバイスのリスト
  createdAt: string; // アカウント作成日時（ISO文字列）
  updatedAt: string; // 最終更新日時（ISO文字列）
  createdBy: string; // アカウント作成方法
  termsAcceptedAt: string; // 利用規約同意日時（ISO文字列）
  isFirstLoginComplete: boolean; // 初回ログイン処理完了フラグ
  inviteCode: string; // 招待コード
  usedInviteCode?: string; // 使用した招待コード（任意）
  deletedAt?: string; // アカウント削除日時（任意、ISO文字列）
};

/* ----------------------------- ユーザーアカウント情報 ----------------------------- */
export type UserAccount = {
  userId: string; // ユーザーID（User.idと対応）
  accountStatus: string; // アカウント状態（active, suspended, banned, pending）
  loginCount: number; // ログイン回数
  lastLoginAt?: string; // 最終ログイン日時（任意、ISO文字列）
  firstLoginAt?: string; // 初回ログイン日時（任意、ISO文字列）
  planType: string; // 利用プランタイプ（free, premium, pro）
  premiumStartAt?: string; // プレミアム開始日時（任意、ISO文字列）
  premiumEndAt?: string; // プレミアム終了日時（任意、ISO文字列）
  coinBalance: number; // 保持コイン残高
  role: string; // ユーザーロール（user, admin, moderator）
  accountRestrictionLevel: 'none' | 'suspended' | 'banned' | 'shadowBanned'; // アカウント制限レベル
  specialFlags: string[]; // 特殊フラグのリスト（例：'developer', 'earlyAccess'）
  promoCodeHistory: string[]; // 使用したプロモコード履歴
  emailChangeToken?: string; // メール変更トークン（任意）
  emailChangeTokenExpires?: string; // メール変更トークン有効期限（任意、ISO文字列）
  pendingEmailChange?: string; // 変更予定メールアドレス（任意）
  updatedAt: string; // 最終更新日時（ISO文字列）
};

/* ----------------------------- 新しい構造化ID管理 ----------------------------- */
export type UserGameId = {
  id: string; // ユニークID
  userId: string; // ユーザーID
  gameId: string; // ゲームID（"apex", "valorant" など）
  value: string; // 実際のゲーム内ID
  createdAt: string; // 作成日時（ISO文字列）
  updatedAt: string; // 更新日時（ISO文字列）
};

export type UserVcId = {
  id: string; // ユニークID
  userId: string; // ユーザーID
  vcToolId: string; // VCツールID（"discord", "ps_party" など）
  value: string; // 実際のVCツールID
  createdAt: string; // 作成日時（ISO文字列）
  updatedAt: string; // 更新日時（ISO文字列）
};

/* ----------------------------- ユーザーゲーム情報 ----------------------------- */
export type UserGameProfile = {
  userId: string; // ユーザーID（User.idと対応）
  ownedGames: string[]; // 所持ゲームのリスト
  ownedVcTools: string[]; // 所持ボイスチャットツールのリスト
  isDiscordLinked: boolean; // Discord連携済みかどうか
  lastMatchedUserIds: string[]; // 最近マッチングしたユーザーIDリスト
  hostedPartyCount: number; // 主催したパーティ数
  joinedPartyCount: number; // 参加したパーティ数
  reputationScore: number; // 評価スコア
  joinedPartyIds: string[]; // 参加中または参加済みのパーティIDリスト
  updatedAt: string; // 最終更新日時（ISO文字列）
  gameIds?: UserGameId[]; // 構造化されたゲームIDリスト
  vcIds?: UserVcId[]; // 構造化されたVCツールIDリスト
};

/* ----------------------------- ユーザー設定 ----------------------------- */
export type UserSettings = {
  userId: string; // ユーザーID（User.idと対応）
  notificationPrefs: Record<string, boolean>; // 通知設定（例：{ dm: true, matchSuccess: false }）
  dmPreference: 'anyone' | 'friendOnly' | 'none'; // ダイレクトメッセージ受信設定
  friendRequestPreference: 'anyone' | 'mutualGameOnly' | 'none'; // フレンド申請受信設定
  updatedAt: string; // 最終更新日時（ISO文字列）
};

/* ------------------------ ユーザー関係性（統一） ------------------------ */
export type UserRelation = {
  userId: string; // 自分のユーザーID
  targetUserId: string; // 関係対象ユーザーID
  type: string; // 関係タイプ（friend等）
  createdAt: string; // 関係作成日時（ISO文字列）
  updatedAt: string; // 関係更新日時（ISO文字列）
  friendMemo?: string; // フレンドメモ（任意）
  partyReview?: {
    rating: 'up' | 'down'; // 評価（良い/悪い）
    tags?: string[]; // 評価タグ（任意）
    comment?: string; // コメント（任意）
  };
};

/* ------------------------ ユーザープロファイル（学習データ） ------------------------ */
export type UserProfile = {
  userId: string; // ユーザーID（User.idと対応）
  updatedAt: string; // 最終更新日時（ISO文字列）

  learnedJoinProfile: {
    type: string; // 学習済み参加プロフィールタイプ
    requireFull: boolean; // フルメンバー必須かどうか
    vcTool: string; // 利用ボイスチャットツール
  };

  activeHoursHistogram: Record<number, number>; // 活動時間帯のヒストグラム（例：{ 21: 15, 22: 20 }）
  learnedFilterBias: string[]; // 学習済みフィルターバイアス（例：['デバイス指定', 'ランク帯限定']）
  playStyleTags: string[]; // プレイスタイルタグ（例：['支援型', '立ち回り重視']）
  postStyleTags: string[]; // 投稿スタイルタグ
  joinStyleTags: string[]; // 参加スタイルタグ
};

/* ----------------------------- パーティメンバー ----------------------------- */
export type PartyMember = {
  id: string; // パーティメンバーID
  partyId: string; // パーティID
  userId: string; // ユーザーID
  joinedAt: string; // 参加日時（ISO文字列）
  leftAt?: string; // 退出日時（任意、ISO文字列）
  roles?: string[]; // 選択したロール（任意）
  user: User; // ユーザー情報
};

/* ----------------------------- マッチ履歴 ----------------------------- */
export type MatchHistory = {
  id: string; // マッチ履歴ID
  partyId: string; // パーティID
  userId: string; // ユーザーID
  gameTitle: string; // ゲームタイトル
  startAt: string; // マッチ開始日時（ISO文字列）
  endedAt: string; // マッチ終了日時（ISO文字列）
  createdAt: string; // 作成日時（ISO文字列）
  party?: Party; // パーティ情報（フロントエンド表示用）
};

// フロントエンド表示用の拡張型
export type MatchHistoryItem = MatchHistory & {
  party?: {
    id: string;
    hostId: string;
    members: Array<{
      id: string;
      userId: string;
      joinedAt: string;
      leftAt?: string;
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

/* ----------------------------- パーティ ----------------------------- */
export type Party = {
  id: string; // パーティID
  hostId: string; // ホストユーザーID
  gameTitle: string; // ゲームタイトル名
  type: string; // パーティタイプ（casual等）
  startAt: string; // パーティ開始日時（ISO文字列）
  requireFull: boolean; // 定員満員必須かどうか
  maxMembers: number; // 最大メンバー数
  acceptedDevices: string[]; // 許可デバイスリスト
  rankRange: string[]; // 許可ランク帯
  vcTool: string; // ボイスチャットツール（VcTool.idに対応）
  message: string; // パーティ説明メッセージ

  createdAt: string; // 作成日時（ISO文字列）
  updatedAt: string; // 更新日時（ISO文字列）
  isFullConfirmed: boolean; // 定員満員確認済みフラグ
  status: string; // パーティ状態（open等）
  endedAt?: string; // 終了日時（任意、ISO文字列）
  isRated: boolean; // 評価済みフラグ
  hasBeenEstablished: boolean; // 一度でも成立したフラグ
  deletedAt?: string; // 削除日時（任意、ISO文字列）

  styleTags: string[]; // プレイスタイルタグ
  ageGroup?: string; // 年齢スタンス（任意、AgeStance.idに対応）
  roles?: string[]; // 役割定義リスト（任意）
  members?: PartyMember[]; // 参加者一覧（フロントエンド表示用）
};

/* ----------------------------- DM・チャット ----------------------------- */
export type DirectMessage = {
  id: string; // DMメッセージID
  senderId: string; // 送信者ユーザーID
  receiverId: string; // 受信者ユーザーID
  content: string; // メッセージ内容
  sentAt: string; // 送信日時（ISO文字列）
  readAt?: string; // 既読日時（任意、ISO文字列）
  isRevoked: boolean; // メッセージ取り消し済みフラグ
};

export type PartyChatMessage = {
  id: string; // パーティチャットメッセージID
  partyId: string; // 対象パーティID
  senderId: string; // 送信者ユーザーID
  content: string; // メッセージ内容
  sentAt: string; // 送信日時（ISO文字列）
  isRevoked: boolean; // メッセージ取り消し済みフラグ
};

/* ----------------------------- 通報・ログ ----------------------------- */
export type ReportLog = {
  id: string; // 通報ログID
  reporterId: string; // 通報者ユーザーID
  targetUserId: string; // 通報対象ユーザーID
  reason: string; // 通報理由
  reportedAt: string; // 通報日時（ISO文字列）
  status: 'pending' | 'resolved' | 'dismissed'; // 通報ステータス
};

export type DMLog = {
  id: string; // DMログID
  userId1: string; // ユーザー1のID
  userId2: string; // ユーザー2のID
  lastSentAt: string; // 最終送信日時（ISO文字列）
  lastReadAt?: string; // 最終既読日時（任意、ISO文字列）
  updatedAt: string; // 最終更新日時（ISO文字列）
};

/* ------------------------ ショップ・アイテム ------------------------ */
export type Item = {
  itemId: string; // アイテムID
  name: string; // アイテム名
  description: string; // アイテム説明
  price: number; // 価格（コインなど）
  category: 'badge' | 'frame' | 'title'; // カテゴリ種別
  isLimited?: boolean; // 限定品フラグ（任意）
  order?: number; // 表示順序（任意）
};

export type ShopItemGlobal = {
  itemId: string; // アイテムID
  startAt: string; // 販売開始日時（ISO文字列）
  endAt: string; // 販売終了日時（ISO文字列）
};

export type ShopItemUser = {
  userId: string; // ユーザーID
  itemId: string; // アイテムID
  offeredAt: string; // 提供日時（ISO文字列）
  expiresAt: string; // 有効期限日時（ISO文字列）
};

export type UserItem = {
  userId: string; // ユーザーID
  itemId: string; // アイテムID
  acquiredAt: string; // 取得日時（ISO文字列）
};

export type UserItemEquipped = {
  userId: string; // ユーザーID
  badgeId?: string; // 装備中バッジID（任意）
  frameId?: string; // 装備中フレームID（任意）
  titleId?: string; // 装備中タイトルID（任意）
};

export type CoinTransaction = {
  userId: string; // ユーザーID
  type: 'gain' | 'spend'; // 取引種別（獲得/消費）
  amount: number; // 取引金額
  reason: string; // 理由説明
  timestamp: string; // 取引日時（ISO文字列）
};

/* ----------------------------- 通知 ----------------------------- */
export type Notification = {
  id: string; // 通知ID
  userId: string; // 対象ユーザーID
  type: 'party_member_joined' | 'party_member_left' | 'party_established' | 'party_started' | 'party_ended' | 'party_chat_message' | 'dm_received' | 'chat_mention' | 'friend_request' | 'friend_request_accepted' | 'user_followed' | 'system_announcement' | 'maintenance_notice' | 'feature_update' | string; // 通知種別
  title: string; // 通知タイトル
  body: string; // 通知本文
  linkUrl?: string; // 関連リンクURL（任意）
  isRead: boolean; // 既読フラグ
  createdAt: string; // 作成日時（ISO文字列）
  priority: number; // 優先度（1: 低, 2: 通常, 3: 高, 4: 緊急）
  category?: string; // カテゴリ（'party', 'chat', 'social', 'system'）
  metadata?: Record<string, unknown>; // メタデータ（JSON）
  expiresAt?: string; // 有効期限（ISO文字列）
};

// 通知優先度
export enum NotificationPriority {
  LOW = 1,
  NORMAL = 2,
  HIGH = 3,
  URGENT = 4
}

// 通知カテゴリ
export enum NotificationCategory {
  PARTY = 'party',
  CHAT = 'chat',
  SOCIAL = 'social',
  SYSTEM = 'system'
}

/* ----------------------------- マスタデータ ----------------------------- */
/** ゲームごとのモード定義（マスタ連携用） */
export type GameMode = {
  gameId: string; // Game.id と対応（例: "apex", "valorant"）
  modes: {
    id: string;   // モードID（例: "casual" | "rank" | "other"）
    name: string; // 表示名（例: "カジュアル" | "ランク" | "その他"）
  }[];
};

/** ゲームごと・モードごとの最大人数定義 */
export type GameMaxMembers = {
  gameId: string; // Game.id と対応
  modes: {
    modeId: string; // GameMode.modes[].id と対応
    maxMembers: number; // そのモードでの最大人数
  }[];
};

/** ゲームごとのスタイルタグ定義 */
export type GameStyleTags = {
  gameId: string; // Game.id と対応
  styleTags: {
    id: string; // スタイルタグID
    name: string; // 表示名
  }[];
};

export type Game = {
  id: string; // ゲームID
  name: string; // ゲーム名
  short: string; // ゲーム略称
  iconUrl: string; // アイコン画像URL
};

export type RankInfo = {
  id: string; // ランクID
  name: string; // ランク名
  color: string; // ランクカラー（HEX形式）
};

export type GameRankInfo = {
  gameId: string; // ゲームID
  ranks: RankInfo[]; // ランク情報のリスト
};

export type Plan = {
  id: string; // プランID（free/ex/pro）
  name: string; // プラン名
  price: number; // 価格
  features: string[]; // プラン特徴のリスト
};

export type Badge = {
  id: string; // バッジID
  name: string; // バッジ名
  icon: string; // アイコン画像パスまたはURL
};

export type RoleDefinition = {
  gameId: string; // ゲームID
  roles: {
    id: string; // 役割ID
    name: string; // 役割名
    max: number; // 最大人数制限
    iconUrl?: string; // アイコン画像URL（任意）
    iconType?: 'material' | 'image' | 'svg'; // アイコンタイプ（任意）
    displayOrder?: number; // 表示順序（任意）
  }[];
};

export type VcTool = {
  id: string; // VCツールID
  name: string; // VCツール名
  iconUrl: string; // アイコン画像URL
};

export type Device = {
  id: string; // デバイスID
  name: string; // デバイス名
  iconUrl: string; // アイコン画像URL
};

export type AgeGroup = {
  id: string; // 年齢グループID
  name: string; // 表示名
};

export type PartyStatus = {
  id: string; // パーティ状態ID
  name: string; // 表示名
};

// フック用の状態型
export type PartyStatusState = {
  isParticipating: boolean;
  party: {
    id: string;
    gameTitle: string;
    isHost: boolean;
    memberCount: number;
    maxMembers: number;
  } | null;
};

// フックの戻り値型
export type UsePartyStatusReturn = {
  status: PartyStatusState | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<PartyStatusState>;
};

export type PartyType = {
  id: string; // パーティタイプID
  name: string; // 表示名
};

export type UserRole = {
  id: string; // ユーザーロールID
  name: string; // 表示名
};

export type RelationType = {
  id: string; // 関係タイプID
  name: string; // 表示名
};

export type UserStatus = {
  id: string; // ユーザー状態ID
  name: string; // 表示名
};

/* ----------------------------- マスターデータAPIレスポンス ----------------------------- */
export type MasterDataResponse = {
  success: boolean;
  data: {
    games: Game[];
    plans: Plan[];
    badges: Badge[];
    vcTools: VcTool[];
    devices: Device[];
    ageGroups: AgeGroup[];
    partyStatuses: PartyStatus[];
    partyTypes: PartyType[];
    userRoles: UserRole[];
    relationTypes: RelationType[];
    userStatuses: UserStatus[];
    gameModes: GameMode[];
    gameMaxMembers: GameMaxMembers[];
    gameStyleTags: GameStyleTags[];
    gameRankInfos: GameRankInfo[];
    roleDefinitions: RoleDefinition[];
  };
  cached: boolean;
  lastUpdated: string;
  error?: string;
  details?: string;
};

export type MasterDataHookReturn = {
  data: MasterDataResponse['data'] | null;
  loading: boolean;
  error: string | null;
};

/* ----------------------------- フィルター状態型 ----------------------------- */
export type FilterState = {
  rankRange: [number, number]; // ランク範囲（インデックス）
  devices: string[]; // 選択されたデバイス（小文字統一）
  vcTool: string[]; // 選択されたVCツール（小文字統一）
  styleTags: string[]; // 選択されたスタイルタグ
  ageGroup: string[]; // 選択された年齢グループ
  requireFull: string[]; // フルメンバー必須フラグ
};

export type SearchFilterProps = {
  gameId: string;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  loading?: boolean;
};

/* ----------------------------- コンポーネントProps型 ----------------------------- */
export type UserCardProps = {
  member: {
    userId: string;
    user: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
    };
    leftAt?: string;
  };
  party: {
    hostId: string;
  };
  currentUserId: string;
  showHost?: boolean;
  showEvaluation?: boolean;
  onEvaluation?: (memberId: string, rating: 'up' | 'down' | null) => void;
  currentRating?: 'up' | 'down' | null;
  isEvaluating?: boolean;
};

export type PartyEvaluationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  party: Party;
  currentUserId: string;
  evaluationType?: 'leave';
  onComplete: () => void;
};



export type PartyStatusManagerProps = {
  party: Party;
  currentUserId: string;
  onLeaveParty: (skipConfirmation?: boolean) => void;
  isEvaluating?: boolean;
};

export type PartyWaitingCardProps = {
  party: Party;
  currentUserId: string;
  onLeaveParty?: (skipConfirmation?: boolean) => void;
  partyCard?: React.ReactNode;
  isEvaluating?: boolean;
};

export type PartyCardProps = {
  party: Party;
  users?: User[];
  currentUserId?: string;
  onJoin?: (party: Party) => void;
  showJoinButton?: boolean;
  isJoining?: boolean;
};

export type PartyListProps = {
  parties: Party[];
  users?: User[];
  currentUserId?: string;
  gameId?: string;
  isLoading?: boolean;
  error?: string | null;
  onJoin?: (party: Party) => void;
  isJoining?: boolean;
};

/* ----------------------------- フックオプション型 ----------------------------- */
export type UsePartiesOptions = {
  gameTitle?: string;
  mode?: string;
  status?: string;
  limit?: number;
  autoRefresh?: boolean;
};

export type UsePartyLeaveOptions = {
  onSuccess?: () => void;
  onError?: (error: string) => void;
};

export type UsePartyPollingOptions = {
  interval?: number;
  enabled?: boolean;
};

export type UseRealtimeOptions = {
  enabled?: boolean;
  onMessage?: (message: unknown) => void;
};

export type UseRealtimePartiesOptions = {
  enabled?: boolean;
  onPartyUpdate?: (party: Party) => void;
};

export type UsePullToRefreshOptions = {
  onRefresh?: () => Promise<void>;
  threshold?: number;
};



/* ----------------------------- 型エイリアス ----------------------------- */
export type SystemTag = string; // システムタグの文字列
export type Timestamp = string; // ISO 8601形式の日時文字列

/* ----------------------------- 型ガード関数 ----------------------------- */
export function isGameProfile(obj: unknown): obj is UserGameProfile {
  if (typeof obj !== 'object' || obj === null) return false;
  const typedObj = obj as Record<string, unknown>;
  return (
    typeof typedObj.userId === 'string' &&
    Array.isArray(typedObj.ownedGames) &&
    Array.isArray(typedObj.ownedVcTools) &&
    typeof typedObj.isDiscordLinked === 'boolean' &&
    Array.isArray(typedObj.lastMatchedUserIds) &&
    typeof typedObj.hostedPartyCount === 'number' &&
    typeof typedObj.joinedPartyCount === 'number' &&
    typeof typedObj.reputationScore === 'number' &&
    Array.isArray(typedObj.joinedPartyIds)
  );
}

export function isRecordString(obj: unknown): obj is Record<string, string> {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    Object.entries(obj).every(([key, value]) => 
      typeof key === 'string' && typeof value === 'string'
    )
  );
}

export function isNavigatorStandalone(navigator: Navigator): navigator is Navigator & { standalone: boolean } {
  return 'standalone' in navigator;
}

export function isStringOrNull(value: unknown): value is string | null {
  return typeof value === 'string' || value === null;
}

export function isStringOrUndefined(value: unknown): value is string | undefined {
  return typeof value === 'string' || value === undefined;
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && !isNaN(value);
}

export function isValidDeviceId(deviceId: string): boolean {
  return STANDARD_DEVICE_IDS.includes(deviceId as typeof STANDARD_DEVICE_IDS[number]);
}

export function isValidVcToolId(vcToolId: string): boolean {
  return STANDARD_VC_TOOL_IDS.includes(vcToolId as typeof STANDARD_VC_TOOL_IDS[number]);
}


export function isValidFilterState(filters: unknown): filters is FilterState {
  if (typeof filters !== 'object' || filters === null) return false;
  const f = filters as Record<string, unknown>;
  
  return (
    Array.isArray(f.rankRange) && f.rankRange.length === 2 &&
    typeof f.rankRange[0] === 'number' && typeof f.rankRange[1] === 'number' &&
    Array.isArray(f.devices) && f.devices.every(d => typeof d === 'string') &&
    Array.isArray(f.vcTool) && f.vcTool.every(v => typeof v === 'string') &&
    Array.isArray(f.styleTags) && f.styleTags.every(s => typeof s === 'string') &&
    Array.isArray(f.ageGroup) && f.ageGroup.every(a => typeof a === 'string') &&
    Array.isArray(f.requireFull) && f.requireFull.every(r => typeof r === 'string')
  );
}