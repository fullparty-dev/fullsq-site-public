import { create } from 'zustand';

import { CACHE, STORAGE_KEYS } from '@/lib/constants';
import { requestJson } from '@/lib/http';
import { getJsonFromStorage, setJsonToStorage } from '@/lib/json-utils';
import type { 
  Game, Plan, Badge, VcTool, Device, AgeGroup,
  PartyType, UserRole, RelationType, UserStatus
} from '@prisma/client';
import type {
  GameRankInfoExtended,
  RoleDefinitionExtended,
  GameStyleTagsExtended,
  GameModeExtended,
  GameMaxMembersExtended
} from '@/types/masterData';

interface MasterData {
  games: Game[];
  plans: Plan[];
  badges: Badge[];
  vcTools: VcTool[];
  devices: Device[];
  ageGroups: AgeGroup[];
  partyStatuses: string[];
  partyTypes: PartyType[];
  userRoles: UserRole[];
  relationTypes: RelationType[];
  userStatuses: UserStatus[];
  gameModes: GameModeExtended[];
  gameMaxMembers: GameMaxMembersExtended[];
  gameStyleTags: GameStyleTagsExtended[];
  gameRankInfos: GameRankInfoExtended[];
  roleDefinitions: RoleDefinitionExtended[];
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

const CACHE_KEY = STORAGE_KEYS.masterDataCache;
const CACHE_DURATION = CACHE.masterData;

export const useMasterDataStore = create<MasterDataState>((set, get) => ({
  data: null,
  loading: true, // 初期状態をtrueに変更（グローバル初期化が完了するまで）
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
        const cached = getJsonFromStorage<{ data: MasterData | null; timestamp: number }>(CACHE_KEY, { data: null, timestamp: 0 });
        if (cached && cached.data && cached.timestamp && (Date.now() - cached.timestamp < CACHE_DURATION)) {
          set({
            data: cached.data,
            isCached: true,
            lastUpdated: new Date(cached.timestamp).toISOString(),
            loading: false
          });
          return;
        }
      }

      const result = await requestJson<{ success: boolean; data: MasterData; cached?: boolean; lastUpdated: string; error?: string }>('/api/master-data');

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
        setJsonToStorage(CACHE_KEY, {
          data: result.data,
          timestamp: Date.now()
        });
      }

    } catch (err) {
      // エラーログは既にUIで通知するためconsoleは不要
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
  // 即座にloading状態を確保してから非同期処理を開始
  const store = useMasterDataStore.getState();
  store.fetchMasterData();
}
