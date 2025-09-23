import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { getAuthToken } from '@/lib/auth';
import type { Party } from '@/types/schema';

/**
 * リアルタイム更新のみでパーティ状態を管理
 * 成功後反映方式：APISuccess → リアルタイム通知 → UI更新
 */
export function useRealtimeParties() {
  const { user, isAuthenticated } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 初回データ取得のみ
  const fetchInitialParties = useCallback(async () => {
    if (!user?.id || !isAuthenticated) {
      setParties([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const token = await getAuthToken();
      const response = await fetch('/api/user/participating-parties', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'パーティの取得に失敗しました');
      }

      const participatingParties = data.data || [];
      setParties(participatingParties);
      setError(null);
      
    } catch (err) {
      console.error('初回パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id, isAuthenticated]); // optionsを依存配列から削除

  // 🎯 楽観的更新は削除：リアルタイム通知のみで状態管理

  // リアルタイム更新で正確な状態に同期（確実なrefetch）
  useRealtime({
    onPartyCreated: async () => {
      console.log('🔄 リアルタイム: パーティ作成 - データ再取得');
      await fetchInitialParties();
    },
    
    onPartyUpdated: async () => {
      console.log('🔄 リアルタイム: パーティ更新 - データ再取得');
      await fetchInitialParties();
    },
    
    onPartyDeleted: async () => {
      console.log('🔄 リアルタイム: パーティ削除 - データ再取得');
      await fetchInitialParties();
    },
    
    onMemberJoined: async (partyId, member) => {
      console.log('🔄 リアルタイム: メンバー参加 - データ再取得', { partyId, member });
      await fetchInitialParties();
    },
    
    onMemberLeft: async (partyId, memberId) => {
      console.log('🔄 リアルタイム: メンバー退出 - データ再取得', { partyId, memberId });
      await fetchInitialParties();
    }
  });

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
