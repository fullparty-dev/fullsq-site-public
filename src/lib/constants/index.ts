// 共通定数の集約
// Phase 1.1: 数値定数・時間・サイズ・キャッシュの統一

// 時間（ミリ秒）
export const TIMEOUT = {
  api: 10000,
  debounceShort: 200,
  debounceDefault: 300,
  debounceLong: 500,
  uiFeedback: 3000,
  redirectShort: 100,
} as const;

// 件数・ページング
export const LIMITS = {
  parties: 50,
  users: 20,
  notifications: 50,
} as const;

// キャッシュ（ミリ秒）
export const CACHE = {
  masterData: 1000 * 60 * 10, // 10分
  images: 1000 * 60 * 60, // 1時間
  maintenance: 1000 * 60 * 5, // 5分
} as const;

// キャッシュ期間（ミリ秒） - 既存コードとの互換性のため
export const MASTER_DATA_CACHE_DURATION_MS = CACHE.masterData;

// ファイルサイズ（バイト）
export const FILE_SIZES = {
  avatarMax: 5 * 1024 * 1024, // 5MB
  bannerMax: 5 * 1024 * 1024, // 5MB
  clipMax: 50 * 1024 * 1024, // 50MB
} as const;

// UI 固定文言
export const MESSAGES = {
  genericError: 'エラーが発生しました。しばらくしてから再度お試しください。',
  authRequired: '認証が必要です',
  requestFailed: 'リクエストに失敗しました',
  networkError: 'ネットワークエラーが発生しました',
  timeout: 'リクエストがタイムアウトしました',
} as const;

// ストレージキー
export const STORAGE_KEYS = {
  masterDataCache: 'master-data-cache-v1',
  lastSearchPath: 'lastSearchPath',
  pendingEmail: 'pendingEmail',
  cachedDisplayID: 'cached-display-id',
} as const;


