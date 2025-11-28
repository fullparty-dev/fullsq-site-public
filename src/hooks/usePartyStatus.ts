import { useState, useCallback, useEffect, useRef } from 'react';

import { getAuthToken } from '@/lib/auth';
import type { PartyStatusState, UsePartyStatusReturn } from '@/types/schema';

import { useAuth } from './useAuth';

/**
 * パーティ参加状況を管理するフック
 * キャッシュなしのシンプル実装（常にバックエンドから取得）
 */
export function usePartyStatus(): UsePartyStatusReturn {
  const { isAuthenticated, user } = useAuth();
  const [status, setStatus] = useState<PartyStatusState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkPartyStatus = useCallback(async (): Promise<PartyStatusState> => {
    // 未認証の場合はデフォルト状態を返す
    if (!isAuthenticated || !user) {
      const defaultStatus: PartyStatusState = {
        partyId: '',
        status: 'closed',
        recruitmentStatus: 'full',
        memberCount: 0,
        maxMembers: 0,
        isHost: false,
        isMember: false,
        isParticipating: false,
        canJoin: false,
        canLeave: false,
        canDisband: false,
        canStart: false,
        canEnd: false,
        lastUpdated: new Date().toISOString()
      };
      setStatus(defaultStatus);
      return defaultStatus;
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getAuthToken();
      const response = await fetch('/api/user/party-status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('パーティ状況の取得に失敗しました');
      }

      const data = await response.json();
      const statusData = data.data as PartyStatusState;
      setStatus(statusData);
      return statusData;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'パーティ状況の取得に失敗しました';
      setError(errorMessage);
      
      // エラー時のフォールバック状態
      const fallbackStatus: PartyStatusState = {
        partyId: '',
        status: 'closed',
        recruitmentStatus: 'full',
        memberCount: 0,
        maxMembers: 0,
        isHost: false,
        isMember: false,
        isParticipating: false,
        canJoin: false,
        canLeave: false,
        canDisband: false,
        canStart: false,
        canEnd: false,
        lastUpdated: new Date().toISOString()
      };
      setStatus(fallbackStatus);
      return fallbackStatus;
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]); // userオブジェクトの代わりにuser?.idを使用（無限ループ防止）

  const checkPartyStatusRef = useRef(checkPartyStatus);
  checkPartyStatusRef.current = checkPartyStatus;

  // 認証済みで初期ロード時にデータがない場合は自動取得
  useEffect(() => {
    if (isAuthenticated && user?.id && status === null && !loading) {
      void checkPartyStatusRef.current();
    }
  }, [isAuthenticated, user?.id, status, loading]); // checkPartyStatusを依存配列から除外

  return {
    status,
    loading,
    error,
    refresh: checkPartyStatus,
    refetch: checkPartyStatus,
    updateStatus: (updates: Partial<PartyStatusState>) => {
      if (status) {
        setStatus({ ...status, ...updates });
      }
    }
  };
}
