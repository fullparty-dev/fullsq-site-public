import { useEffect } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useParticipatingPartiesStore } from '@/store/useParticipatingPartiesStore';

/**
 * 参加中パーティを管理するフック（Zustandストアベース）
 * グローバルストアを使用するため、複数コンポーネントで状態を共有
 */
export function useParties() {
  const { isAuthenticated, user } = useAuth();
  const { parties, loading, error, hasInitialized, fetchParties } = useParticipatingPartiesStore();

  // 認証済みで初期化されていない場合は自動取得
  useEffect(() => {
    if (isAuthenticated && user?.id && !hasInitialized && !loading) {
      void fetchParties();
    }
  }, [isAuthenticated, user?.id, hasInitialized, loading, fetchParties]);

  return {
    parties,
    loading,
    error,
    refetch: fetchParties
  };
}