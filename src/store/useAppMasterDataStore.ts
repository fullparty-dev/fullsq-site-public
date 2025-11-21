import { create } from 'zustand';

import { STORAGE_KEYS } from '@/lib/constants';
import { requestJson } from '@/lib/http';
import { setJsonToStorage } from '@/lib/json-utils';

// その他のマスターデータ（DBから取得）
export interface AppMasterData {
  plans: unknown[];
  badges: unknown[];
  partyStatuses: unknown[];
  partyTypes: unknown[];
  userRoles: unknown[];
  relationTypes: unknown[];
  userStatuses: unknown[];
  lastUpdated: string;
}

interface AppMasterDataState {
  data: AppMasterData | null;
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  isCached: boolean;
  
  // アクション
  fetchAppMasterData: (forceRefresh?: boolean) => Promise<void>;
  clearError: () => void;
}

const CACHE_KEY = STORAGE_KEYS.masterDataCache;

export const useAppMasterDataStore = create<AppMasterDataState>((set, get) => ({
  // 初期状態
  data: null,
  loading: false,
  error: null,
  lastUpdated: null,
  isCached: false,

  fetchAppMasterData: async (forceRefresh = false) => {
    const state = get();
    
    // 既にデータが取得済みで、強制更新でない場合はスキップ
    if (!forceRefresh && state.data && state.data.plans && state.data.plans.length > 0 && !state.loading) {
      return;
    }

    set({ loading: true, error: null });

    try {
      // APIから取得
      const result = await requestJson<{ success: boolean; data: Partial<AppMasterData>; cached?: boolean; lastUpdated: string; error?: string }>('/api/master-data');

      if (!result.success) {
        throw new Error(result.error || 'マスターデータの取得に失敗しました');
      }

      const appMasterData: AppMasterData = {
        plans: result.data.plans || [],
        badges: result.data.badges || [],
        partyStatuses: result.data.partyStatuses || [],
        partyTypes: result.data.partyTypes || [],
        userRoles: result.data.userRoles || [],
        relationTypes: result.data.relationTypes || [],
        userStatuses: result.data.userStatuses || [],
        lastUpdated: result.lastUpdated || new Date().toISOString(),
      };

      set({
        data: appMasterData,
        isCached: result.cached || false,
        lastUpdated: result.lastUpdated || new Date().toISOString(),
        loading: false,
        error: null
      });

      // ローカルストレージにキャッシュ
      if (typeof window !== 'undefined') {
        setJsonToStorage(CACHE_KEY, {
          data: appMasterData,
          timestamp: Date.now()
        });
      }

    } catch (err) {
      set({
        data: null,
        error: err instanceof Error ? err.message : 'マスターデータの取得に失敗しました',
        loading: false
      });
    }
  },

  clearError: () => set({ error: null })
}));

// グローバル初期化（アプリ起動時に1回だけ実行）
if (typeof window !== 'undefined') {
  const store = useAppMasterDataStore.getState();
  store.fetchAppMasterData();
}
