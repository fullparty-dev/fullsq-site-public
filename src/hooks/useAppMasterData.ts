import { useEffect } from 'react';

import { useAppMasterDataStore } from '@/store/useAppMasterDataStore';
import type { AppMasterData } from '@/store/useAppMasterDataStore';

interface UseAppMasterDataReturn {
  data: AppMasterData | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isCached: boolean;
  lastUpdated: string | null;
}

/**
 * その他のマスターデータ（plans, badges等）を取得するフック
 * DBから取得するため、loading状態とエラーハンドリングが必要
 */
export function useAppMasterData(): UseAppMasterDataReturn {
  const { data, loading, error, isCached, lastUpdated, fetchAppMasterData } = useAppMasterDataStore();

  // コンポーネントマウント時にデータを確保（既にあればスキップ）
  useEffect(() => {
    if (!data && !loading) {
      fetchAppMasterData();
    }
  }, [data, loading, fetchAppMasterData]);

  return {
    data,
    loading,
    error,
    refetch: () => fetchAppMasterData(true),
    isCached,
    lastUpdated
  };
}
