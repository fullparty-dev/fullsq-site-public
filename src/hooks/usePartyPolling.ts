import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import type { Party } from '@/types/schema';

interface UsePartyPollingOptions {
  intervalMs?: number;
  onPartyUpdated?: (parties: Party[]) => void;
}

export function usePartyPolling(options: UsePartyPollingOptions = {}) {
  const { user, isAuthenticated } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateRef = useRef<string>('');

  const fetchParties = useCallback(async () => {
    if (!user?.id || !isAuthenticated) return;
    
    try {
      const response = await fetch('/api/parties?limit=100');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング
      const participatingParties = data.parties.filter((party: Party) => {
        if (!user?.id) return false;
        return party.members && party.members.some((member: { user?: { id: string }; id?: string; leftAt?: string | null }) => {
          // APIレスポンスの構造に合わせて型チェック
          if ('user' in member && member.user) {
            return member.user.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          } else if ('id' in member) {
            return member.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          }
          return false;
        });
      });
      
      // 変更検出（isRatedは除外して無限ループを防ぐ）
      const currentHash = JSON.stringify(participatingParties.map((p: Party) => ({
        id: p.id,
        memberCount: p.members?.filter(m => !(m as { leftAt?: string | null }).leftAt).length || 0,
        status: p.status,
        updatedAt: p.updatedAt,
        // isRatedは評価完了後の無限ループを防ぐため除外
      })));
      
      if (currentHash !== lastUpdateRef.current) {
        lastUpdateRef.current = currentHash;
        setParties(participatingParties);
        
        if (options.onPartyUpdated) {
          options.onPartyUpdated(participatingParties);
        }
      }
      
      setError(null);
      
    } catch (err) {
      console.error('ポーリング: パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [user?.id, isAuthenticated, options]);

  // 初回取得
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      fetchParties();
    }
  }, [isAuthenticated, user?.id, fetchParties]);

  // ポーリング開始
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }

    const interval = options.intervalMs || 3000; // デフォルト3秒間隔
    
    intervalRef.current = setInterval(() => {
      fetchParties();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isAuthenticated, user?.id, fetchParties, options.intervalMs]);

  return {
    parties,
    loading,
    error,
    refetch: fetchParties
  };
}
