import { useState, useEffect, useCallback } from 'react';

import { getAuthToken } from '@/lib/auth';
import { usePartyStatusStore } from '@/store/usePartyStatusStore';
import type { PartyStatusState, UsePartyStatusReturn } from '@/types/schema';

import { useAuth } from './useAuth';

export function usePartyStatus(): UsePartyStatusReturn {
  const { isAuthenticated, user } = useAuth();
  const { setCachedStatus, cachedStatus, isInitialized, markAsInitialized } = usePartyStatusStore();
  const [status, setStatus] = useState<PartyStatusState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkPartyStatus = useCallback(async (): Promise<PartyStatusState> => {
    if (!isAuthenticated || !user) {
      const defaultStatus = {
        partyId: '',
        status: 'closed' as const,
        recruitmentStatus: 'full' as const,
        memberCount: 0,
        maxMembers: 0,
        isHost: false,
        isMember: false,
        isParticipating: false,
        canJoin: false,
        canLeave: false,
        canDisband: false,
        canDelete: false,
        canStart: false,
        canEnd: false,
        lastUpdated: new Date().toISOString()
      };
      setStatus(defaultStatus);
      setCachedStatus(defaultStatus);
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
      setStatus(data.data);
      setCachedStatus(data.data); // キャッシュに保存
      return data.data;
    } catch (err) {
      // エラーログは既にUIで通知するためconsoleは不要
      setError(err instanceof Error ? err.message : 'パーティ状況の取得に失敗しました');
      const fallbackStatus = {
        partyId: '',
        status: 'closed' as const,
        recruitmentStatus: 'full' as const,
        memberCount: 0,
        maxMembers: 0,
        isHost: false,
        isMember: false,
        isParticipating: false,
        canJoin: false,
        canLeave: false,
        canDisband: false,
        canDelete: false,
        canStart: false,
        canEnd: false,
        lastUpdated: new Date().toISOString()
      };
      setCachedStatus(fallbackStatus);
      return fallbackStatus;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, setCachedStatus]);

  useEffect(() => {
    // キャッシュされたデータがあれば即座に使用
    if (cachedStatus && !isInitialized) {
      setStatus(cachedStatus);
      markAsInitialized();
      return;
    }
    
    // 初回またはキャッシュがない場合のみAPI呼び出し
    if (!isInitialized) {
      checkPartyStatus();
    }
  }, [checkPartyStatus, cachedStatus, isInitialized, markAsInitialized]);

  return {
    status: status || cachedStatus, // キャッシュデータを優先
    loading,
    error,
    refresh: async () => {
      return await checkPartyStatus();
    },
    refetch: async () => {
      return await checkPartyStatus();
    },
    updateStatus: (updates: Partial<PartyStatusState>) => {
      if (status) {
        setStatus({ ...status, ...updates });
      }
    }
  };
}
