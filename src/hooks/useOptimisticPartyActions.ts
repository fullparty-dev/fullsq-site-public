import { useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import type { PartyMember } from '@/types/schema';

interface UseOptimisticPartyActionsProps {
  optimisticJoin: (partyId: string, tempMember: PartyMember) => void;
  optimisticLeave: (partyId: string, userId: string) => void;
  rollbackJoin: (partyId: string, userId: string) => void;
  rollbackLeave: (partyId: string, userId: string) => void;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

/**
 * Optimistic Updates対応のパーティ参加・退出操作
 */
export function useOptimisticPartyActions({
  optimisticJoin,
  optimisticLeave,
  rollbackJoin,
  rollbackLeave,
  onSuccess,
  onError
}: UseOptimisticPartyActionsProps) {
  const { user } = useAuth();

  // 楽観的参加処理
  const joinParty = useCallback(async (partyId: string, roles: string[] = []) => {
    if (!user?.id) {
      onError?.('ユーザー情報が取得できません');
      return;
    }

    // 1. 即座にUIを更新（楽観的更新）
    const tempMember: PartyMember = {
      id: `temp_${Date.now()}`,
      partyId,
      userId: user.id,
      joinedAt: new Date().toISOString(),
      leftAt: undefined,
      roles,
      user: {
        id: user.id,
        email: user.email || '',
        displayID: user.user_metadata?.display_id || '',
        name: user.user_metadata?.name || '',
        avatarUrl: user.user_metadata?.avatar_url || undefined,
        bannerUrl: undefined,
        bio: undefined,
        clipUrl: undefined,
        devices: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'optimistic',
        termsAcceptedAt: new Date().toISOString(),
        isFirstLoginComplete: true,
        inviteCode: '',
        usedInviteCode: undefined,
        deletedAt: undefined
      }
    };

    optimisticJoin(partyId, tempMember);

    try {
      // 2. API呼び出し
      const token = await getAuthToken();
      const response = await fetch(`/api/party/${partyId}/join`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ roles })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'パーティへの参加に失敗しました');
      }

      // 3. 成功 → リアルタイム通知で正確なデータを受信するため何もしない
      onSuccess?.();
      
    } catch (error) {
      // 4. 失敗 → UIを元に戻す（ロールバック）
      rollbackJoin(partyId, user.id);
      const errorMessage = error instanceof Error ? error.message : 'パーティへの参加に失敗しました';
      onError?.(errorMessage);
      throw error;
    }
  }, [user, optimisticJoin, rollbackJoin, onSuccess, onError]);

  // 楽観的退出処理
  const leaveParty = useCallback(async (partyId: string) => {
    if (!user?.id) {
      onError?.('ユーザー情報が取得できません');
      return;
    }

    // 1. 即座にUIを更新（楽観的更新）
    optimisticLeave(partyId, user.id);

    try {
      // 2. API呼び出し
      const token = await getAuthToken();
      const response = await fetch(`/api/party/${partyId}/leave`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'パーティからの退出に失敗しました');
      }

      // 3. 成功 → リアルタイム通知で正確なデータを受信するため何もしない
      onSuccess?.();
      
    } catch (error) {
      // 4. 失敗 → UIを元に戻す（ロールバック）
      rollbackLeave(partyId, user.id);
      const errorMessage = error instanceof Error ? error.message : 'パーティからの退出に失敗しました';
      onError?.(errorMessage);
      throw error;
    }
  }, [user, optimisticLeave, rollbackLeave, onSuccess, onError]);

  return {
    joinParty,
    leaveParty
  };
}
