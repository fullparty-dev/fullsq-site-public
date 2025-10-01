import { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useApiDebounce } from '@/hooks/useDebounce';
import { getParticipatingParties } from '@/lib/api/parties';
import type { Party } from '@/types/schema';

/**
 * パーティ状態を管理するフック
 */
export function useParties() {
  const { user, isAuthenticated } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // データ取得（デバウンス付き）
  const fetchInitialPartiesInternal = useCallback(async () => {
    if (!user?.id || !isAuthenticated) {
      setParties([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const result = await getParticipatingParties();
      
      if (!result.success) {
        throw new Error('パーティの取得に失敗しました');
      }

      setParties(result.parties || []);
      setError(null);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id, isAuthenticated]);

  const [fetchInitialParties] = useApiDebounce(fetchInitialPartiesInternal, 300);

  // 初回データ取得
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      fetchInitialParties();
    } else {
      setLoading(false);
      setParties([]);
      setError(null);
    }
  }, [isAuthenticated, user?.id, fetchInitialParties]);

  return {
    parties,
    loading,
    error,
    refetch: fetchInitialParties
  };
}