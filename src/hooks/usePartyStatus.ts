import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { getAuthToken } from '@/lib/auth';

interface PartyStatus {
  isParticipating: boolean;
  party: {
    id: string;
    gameTitle: string;
    isHost: boolean;
    memberCount: number;
    maxMembers: number;
  } | null;
}

export function usePartyStatus() {
  const { isAuthenticated, user } = useAuth();
  const [status, setStatus] = useState<PartyStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkPartyStatus = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setStatus({ isParticipating: false, party: null });
      return { isParticipating: false, party: null };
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
      return data.data;
    } catch (err) {
      console.error('パーティ状況チェックエラー:', err);
      setError(err instanceof Error ? err.message : 'パーティ状況の取得に失敗しました');
      return { isParticipating: false, party: null };
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    checkPartyStatus();
  }, [checkPartyStatus]);

  return {
    status,
    loading,
    error,
    refetch: checkPartyStatus
  };
}
