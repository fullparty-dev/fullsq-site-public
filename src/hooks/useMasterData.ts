import { useEffect } from 'react';

import { useMasterDataStore } from '@/store/useMasterDataStore';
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

/**
 * マスターデータを取得するフック（Zustandストアベース）
 * グローバルストアを使用するため、複数コンポーネントで呼び出しても重複取得されない
 */
export function useMasterData(): UseMasterDataReturn {
  const { data, loading, error, isCached, lastUpdated, fetchMasterData } = useMasterDataStore();

  // コンポーネントマウント時にデータを確保（既にあればスキップ）
  useEffect(() => {
    if (!data && !loading) {
      fetchMasterData();
    }
  }, [data, loading, fetchMasterData]);

  return {
    data,
    loading,
    error,
    refetch: () => fetchMasterData(true),
    isCached,
    lastUpdated
  };
}
