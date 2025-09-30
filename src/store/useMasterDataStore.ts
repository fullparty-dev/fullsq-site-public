import { create } from 'zustand';
import type { 
  Game, Plan, Badge, VcTool, Device, AgeGroup,
  PartyStatus, PartyType, UserRole, RelationType, UserStatus,
  GameMode, GameMaxMembers, GameStyleTags, GameRankInfo, RoleDefinition 
} from '@/types/schema';

interface MasterData {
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
}

interface MasterDataState {
  data: MasterData | null;
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  isCached: boolean;
  
  // アクション
  fetchMasterData: (forceRefresh?: boolean) => Promise<void>;
  clearError: () => void;
}

const CACHE_KEY = 'master-data-cache';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24時間

export const useMasterDataStore = create<MasterDataState>((set, get) => ({
  data: null,
  loading: false,
  error: null,
  lastUpdated: null,
  isCached: false,

  fetchMasterData: async (forceRefresh = false) => {
    const state = get();
    
    // 既にデータがあり、強制更新でない場合はスキップ
    if (!forceRefresh && state.data && !state.loading) {
      return;
    }

    set({ loading: true, error: null });

    try {
      // ローカルストレージからキャッシュを確認
      if (!forceRefresh && typeof window !== 'undefined') {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const { data: cachedData, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_DURATION) {
            set({
              data: cachedData,
              isCached: true,
              lastUpdated: new Date(timestamp).toISOString(),
              loading: false
            });
            return;
          }
        }
      }

      const response = await fetch('/api/master-data');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'マスターデータの取得に失敗しました');
      }

      set({
        data: result.data,
        isCached: result.cached || false,
        lastUpdated: result.lastUpdated,
        loading: false,
        error: null
      });

      // ローカルストレージにキャッシュ
      if (typeof window !== 'undefined') {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          data: result.data,
          timestamp: Date.now()
        }));
      }

    } catch (err) {
      console.error('❌ マスターデータ取得エラー:', err);
      set({
        error: err instanceof Error ? err.message : 'マスターデータの取得に失敗しました',
        loading: false
      });
    }
  },

  clearError: () => set({ error: null })
}));

// グローバル初期化（アプリ起動時に1回だけ実行）
if (typeof window !== 'undefined') {
  const initMasterData = async () => {
    const store = useMasterDataStore.getState();
    await store.fetchMasterData();
  };
  
  // 初回ロード
  initMasterData();
}
