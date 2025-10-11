import { useEffect } from 'react';

import { useMasterDataStore } from '@/store/useMasterDataStore';
import type { MasterDataResponse } from '@/lib/api/masterData';

// 新しい構造化型を使用（MasterDataResponseから直接インポート）
type MasterData = MasterDataResponse;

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
