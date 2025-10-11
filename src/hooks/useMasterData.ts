import { useEffect } from 'react';

import { useMasterDataStore } from '@/store/useMasterDataStore';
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
