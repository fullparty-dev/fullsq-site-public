import { useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { requestJsonWithAuth } from '@/lib/http';
// PartyMember 型は現時点で未使用

interface UsePartyActionsProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

/**
 * 成功後反映のパーティ参加・退出操作
 * リアルタイム通知による即座更新を活用
 */
export function usePartyActions({
  onSuccess,
  onError
}: UsePartyActionsProps) {
  const { user } = useAuth();

  // 🎯 成功後反映の参加処理（楽観的更新なし）
  const joinParty = useCallback(async (partyId: string, roles: string[] = []) => {
    if (!user?.id) {
      onError?.('ユーザー情報が取得できません');
      return;
    }

    try {
      // 1. API呼び出し（楽観的更新なし）
      await requestJsonWithAuth(`/api/party/${partyId}/join`, {
        method: 'POST',
        body: JSON.stringify({ roles })
      });

      // 2. 成功 → リアルタイム通知で正確なデータを受信
      onSuccess?.();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'パーティへの参加に失敗しました';
      onError?.(errorMessage);
      throw error;
    }
  }, [user, onSuccess, onError]);

  // 🎯 成功後反映の退出処理（楽観的更新なし）
  const leaveParty = useCallback(async (partyId: string) => {
    if (!user?.id) {
      onError?.('ユーザー情報が取得できません');
      return;
    }

    try {
      // 1. API呼び出し（楽観的更新なし）
      await requestJsonWithAuth(`/api/party/${partyId}/leave`, {
        method: 'POST'
      });

      // 2. 成功 → リアルタイム通知で正確なデータを受信
      onSuccess?.();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'パーティからの退出に失敗しました';
      onError?.(errorMessage);
      throw error;
    }
  }, [user, onSuccess, onError]);

  return {
    joinParty,
    leaveParty
  };
}
