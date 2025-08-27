import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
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
  const optionsRef = useRef(options);

  // optionsRefを最新のoptionsで更新
  optionsRef.current = options;

  const fetchParties = useCallback(async () => {
    if (!user?.id || !isAuthenticated) return;
    
    try {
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
      
      // 変更検出（isRatedは除外して無限ループを防ぐ）
      const currentHash = JSON.stringify(participatingParties.map((p: Party) => ({
        id: p.id,
        memberCount: p.members?.length || 0,
        status: p.status,
        updatedAt: p.updatedAt,
        hasBeenEstablished: p.hasBeenEstablished,
        // isRatedは評価完了後の無限ループを防ぐため除外
      })));
      
      if (currentHash !== lastUpdateRef.current) {
        lastUpdateRef.current = currentHash;
        setParties(participatingParties);
        
        // options.onPartyUpdatedは直接呼び出し（依存配列から除外）
        if (optionsRef.current.onPartyUpdated) {
          optionsRef.current.onPartyUpdated(participatingParties);
        }
      }
      
      setError(null);
      
    } catch (err) {
      console.error('ポーリング: パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [user?.id, isAuthenticated]);

  // 初回取得
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      fetchParties();
    } else {
      // 未ログインの場合はローディング状態をリセット
      setLoading(false);
      setParties([]);
      setError(null);
      // 既存のインターバルをクリア
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [isAuthenticated, user?.id, fetchParties]);

  // ポーリング開始
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      // 未ログイン時は既存のインターバルをクリア
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const interval = optionsRef.current.intervalMs || 3000; // デフォルト3秒間隔
    
    intervalRef.current = setInterval(() => {
      fetchParties();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isAuthenticated, user?.id, fetchParties]);

  return {
    parties,
    loading,
    error,
    refetch: fetchParties
  };
}
