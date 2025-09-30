import { create } from 'zustand';

export interface MaintenanceInfo {
  id: string;
  isAnnouncement: boolean;
  isMaintenance: boolean;
  status: string; // "emergency", "scheduled", "active"
  startAt: string | null;
  endAt: string | null;
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

interface MaintenanceState {
  info: MaintenanceInfo | null;
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  
  // アクション
  fetchMaintenanceInfo: (forceRefresh?: boolean) => Promise<void>;
  clearError: () => void;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5分

export const useMaintenanceStore = create<MaintenanceState>((set, get) => ({
  info: null,
  loading: false,
  error: null,
  lastFetched: null,

  fetchMaintenanceInfo: async (forceRefresh = false) => {
    const state = get();
    
    // キャッシュが有効で、強制更新でない場合はスキップ
    if (!forceRefresh && state.info && state.lastFetched) {
      const elapsed = Date.now() - state.lastFetched;
      if (elapsed < CACHE_DURATION) {
        return;
      }
    }

    set({ loading: true, error: null });

    try {
      const response = await fetch('/api/maintenance');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      set({
        info: data.success && data.data ? data.data : null,
        loading: false,
        error: null,
        lastFetched: Date.now()
      });

    } catch (err) {
      console.error('❌ メンテナンス情報取得エラー:', err);
      set({
        error: err instanceof Error ? err.message : 'メンテナンス情報の取得に失敗しました',
        loading: false
      });
    }
  },

  clearError: () => set({ error: null })
}));

// グローバル初期化（アプリ起動時に1回だけ実行）
if (typeof window !== 'undefined') {
  const initMaintenanceInfo = async () => {
    const store = useMaintenanceStore.getState();
    await store.fetchMaintenanceInfo();
  };
  
  // 初回ロード
  initMaintenanceInfo();
}
