import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { useApiDebounce } from '@/hooks/useDebounce';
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

  // 初回データ取得のみ（デバウンス付き）
  const fetchInitialPartiesInternal = useCallback(async () => {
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
  }, [user?.id, isAuthenticated]);

  const [fetchInitialParties] = useApiDebounce(fetchInitialPartiesInternal, 300);

  // 🎯 楽観的更新は削除：リアルタイム通知のみで状態管理

  // 🎯 楽観的更新でリアルタイム性を向上
  const { status: realtimeStatus } = useRealtime({
    onPartyCreated: (newParty) => {
      setParties(prev => [newParty, ...prev]);
    },
    
    onPartyUpdated: (updatedParty) => {
      setParties(prev => 
        prev.map(party => 
          party.id === updatedParty.id ? updatedParty : party
        )
      );
    },
    
    onPartyDeleted: (deletedPartyId) => {
      setParties(prev => 
        prev.filter(party => party.id !== deletedPartyId)
      );
    },
    
    onMemberJoined: (partyId, member) => {
      console.log('🔄 入室イベントを受信、楽観的更新中...');
      setParties(prev => 
        prev.map(party => {
          if (party.id === partyId) {
            const updatedMembers = [...(party.members || []), member];
            return { ...party, members: updatedMembers };
          }
          return party;
        })
      );
    },
    
    onMemberLeft: (partyId, memberId) => {
      console.log('🔄 退出イベントを受信、楽観的更新中...');
      setParties(prev => 
        prev.map(party => {
          if (party.id === partyId) {
            const updatedMembers = party.members?.filter(member => 
              (member as { userId: string }).userId !== memberId
            ) || [];
            return { ...party, members: updatedMembers };
          }
          return party;
        })
      );
    }
  });

  // 🚨 リアルタイムが失敗した場合のフォールバック: 手動更新を促す
  useEffect(() => {
    if (realtimeStatus === 'CHANNEL_ERROR' || realtimeStatus === 'CLOSED') {
      console.warn('リアルタイム機能が無効です。手動でページを更新してください。');
    }
  }, [realtimeStatus]);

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
    refetch: fetchInitialParties,
    realtimeStatus // リアルタイム状態も返す
  };
}
