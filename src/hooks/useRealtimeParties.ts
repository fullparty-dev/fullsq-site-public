import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import type { Party } from '@/types/schema';

interface UseRealtimePartiesOptions {
  gameTitle?: string;
  mode?: string;
  limit?: number;
  enabled?: boolean; // リアルタイム機能の有効/無効を制御
}

/**
 * 既存のパーティ取得処理にリアルタイム機能を追加するフック
 * 既存のコードを変更せずに使用可能
 */
export function useRealtimeParties(options: UseRealtimePartiesOptions = {}) {
  const { isAuthenticated, user } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<number>(Date.now());

  // 初期データ取得（既存のAPIを使用）
  const fetchParties = useCallback(async () => {
    if (!isAuthenticated) {
      setParties([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (options.gameTitle) {
        params.set('gameTitle', options.gameTitle);
      }
      if (options.mode) {
        params.set('mode', options.mode);
      }
      params.set('limit', (options.limit || 50).toString());

      const response = await fetch(`/api/parties?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setParties(data.parties || []);
      setLastFetch(Date.now());
      
    } catch (err) {
      console.error('パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, options.gameTitle, options.mode, options.limit]);

  // 初回データ取得
  useEffect(() => {
    fetchParties();
  }, [fetchParties]);

  // リアルタイム更新（オプション）
  useRealtime(options.enabled !== false ? {
    onPartyCreated: (newParty) => {
      // 同じゲームのパーティのみ追加
      if (options.gameTitle && newParty.gameTitle !== options.gameTitle) {
        return;
      }
      setParties(prev => {
        // 重複チェック
        if (prev.some(p => p.id === newParty.id)) {
          return prev;
        }
        return [newParty, ...prev];
      });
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
    
    onMemberJoined: () => {
      // メンバー変更時は全体を再取得（安全）
      if (Date.now() - lastFetch > 1000) { // 1秒以内の連続取得を防ぐ
        fetchParties();
      }
    },
    
    onMemberLeft: () => {
      // メンバー変更時は全体を再取得（安全）
      if (Date.now() - lastFetch > 1000) {
        fetchParties();
      }
    }
  } : {});

  // 参加中のパーティを取得
  const participatingParties = parties.filter(party => {
    if (!user?.id) return false;
    return party.members && party.members.some((member: { userId?: string; user?: { id: string }; id?: string; leftAt?: string | null }) => {
      const memberUserId = member.userId || member.user?.id || member.id;
      return memberUserId === user.id && 
        (member.leftAt === null || member.leftAt === undefined);
    });
  });

  // ホスト中のパーティを取得
  const hostingParties = parties.filter(party => 
    party.hostId === user?.id && party.status !== 'ended'
  );

  return {
    parties,
    participatingParties,
    hostingParties,
    loading,
    error,
    refetch: fetchParties,
    lastFetch
  };
}
