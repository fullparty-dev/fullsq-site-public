import { useState, useEffect, useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { getParties, type PartyWithDetails } from '@/lib/api/parties';
import type { UsePartiesOptions } from '@/types/schema';

export function useParties(options: UsePartiesOptions = {}) {
  const { isAuthenticated, user } = useAuth();
  const [parties, setParties] = useState<PartyWithDetails[]>([]);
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
  const participatingParties: PartyWithDetails[] = parties.filter(party =>
    party.members?.some(member => member.userId === user?.id && !member.leftAt)
  );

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
