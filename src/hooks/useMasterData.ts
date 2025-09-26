import { useState, useEffect, useCallback } from 'react';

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

interface UseMasterDataReturn {
  data: MasterData | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isCached: boolean;
  lastUpdated: string | null;
}

const CACHE_KEY = 'master-data-cache';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24時間

export function useMasterData(): UseMasterDataReturn {
  const [data, setData] = useState<MasterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCached, setIsCached] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const fetchMasterData = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError(null);

      // ローカルストレージからキャッシュを確認
      if (!forceRefresh) {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const { data: cachedData, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_DURATION) {
            console.log('🚀 マスターデータをローカルキャッシュから取得');
            setData(cachedData);
            setIsCached(true);
            setLastUpdated(new Date(timestamp).toISOString());
            setLoading(false);
            return;
          }
        }
      }

      console.log('🔄 マスターデータをAPIから取得中...');
      
      const response = await fetch('/api/master-data');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'マスターデータの取得に失敗しました');
      }

      setData(result.data);
      setIsCached(result.cached || false);
      setLastUpdated(result.lastUpdated);

      // ローカルストレージにキャッシュ
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        data: result.data,
        timestamp: Date.now()
      }));

      console.log('✅ マスターデータをローカルキャッシュに保存完了');

    } catch (err) {
      console.error('❌ マスターデータ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'マスターデータの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, []);

  const refetch = useCallback(async () => {
    await fetchMasterData(true);
  }, [fetchMasterData]);

  useEffect(() => {
    fetchMasterData();
  }, [fetchMasterData]);

  return {
    data,
    loading,
    error,
    refetch,
    isCached,
    lastUpdated
  };
}
