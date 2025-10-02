import { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { getParties } from '@/lib/api/parties';
import type { Party } from '@prisma/client';
import type { UsePartiesOptions } from '@/types/schema';

export function useParties(options: UsePartiesOptions = {}) {
  const { isAuthenticated, user } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // パーティ一覧を取得する関数
  const fetchParties = useCallback(async () => {
    if (!isAuthenticated) {
      setParties([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getParties({
        ...(options.gameTitle ? { gameTitle: options.gameTitle } : {}),
        limit: options.limit || 50,
      });
      
      setParties(result.parties || []);
      
    } catch (err) {
      // パーティ取得エラー
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, options.gameTitle, options.limit]);

  // 初期データ取得
  useEffect(() => {
    fetchParties();
  }, [fetchParties]);


  // 参加中のパーティのみをフィルタリング
  // 注意: Party型にmembersプロパティが存在しないため、現在は空配列を返す
  const participatingParties: Party[] = [];

  // ホストしているパーティのみをフィルタリング
  const hostingParties = parties.filter(party => 
    party.hostId === user?.id && party.partyStatus === 'open'
  );

  return {
    parties,
    participatingParties,
    hostingParties,
    loading,
    error,
    refetch: fetchParties
  };
}
