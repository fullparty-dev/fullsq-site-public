'use client'

import { useState, useCallback, useEffect } from 'react'
import PartyCard from '@/components/game/PartyCard'
import { useAuth } from '@/hooks/useAuth'
import { useParties } from '@/hooks/useParticipatingParties'
import { usePartyStatus } from '@/hooks/usePartyStatus'
import { useRealtime } from '@/hooks/useRealtime'
import type { PartyStatusManagerProps, PartyWithStringDates } from '@/types/schema'
import { useToast } from '@/components/ui/toast'
import { getAuthToken, authFetch } from '@/lib/auth'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

export default function PartyStatusManager({ 
  partyId
}: PartyStatusManagerProps) {
  const { user, isAuthenticated } = useAuth()
  const { parties, refetch: refetchPartiesRaw } = useParties()
  
  // デバッグ用：partiesの内容を確認
  useEffect(() => {
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development' && parties.length > 0) {
      // eslint-disable-next-line no-console
      console.log('[PartyStatusManager] Parties loaded', {
        partyId,
        partiesCount: parties.length,
        partyIds: parties.map(p => p.id),
        found: parties.find(p => p.id === partyId) !== undefined
      });
    }
  }, [partyId, parties]);
  const { refetch: refetchPartyStatus } = usePartyStatus()
  const toast = useToast()
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  
  // 型安全なrefetch関数
  const refetchParties = useCallback(async () => {
    await refetchPartiesRaw();
  }, [refetchPartiesRaw])

  // 入退室通知を既読化する関数
  const markJoinLeaveNotificationsAsRead = useCallback(async () => {
    if (!user?.id) return;

    try {
      // 未読の入退室通知を取得
      const res = await authFetch('/api/notifications', {
        method: 'GET',
      });
      const data = await res.json() as {
        notifications: Array<{
          id: string;
          type: string;
          isRead: boolean;
          metadata?: {
            partyId?: string;
          };
        }>;
      };

      // このパーティの未読入退室通知をフィルタ
      const joinLeaveNotifications = data.notifications.filter(
        (n) =>
          (n.type === 'party_member_joined' || n.type === 'party_member_left') &&
          !n.isRead &&
          n.metadata?.partyId === partyId
      );

      // 各通知を既読にする
      if (joinLeaveNotifications.length > 0) {
        await Promise.all(
          joinLeaveNotifications.map((n) =>
            authFetch(`/api/notifications/${n.id}/read`, {
              method: 'POST',
            })
          )
        );
      }
    } catch {
      // エラーは無視
    }
  }, [partyId, user?.id]);

  // ページマウント時に未読入退室通知を既読化
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      void markJoinLeaveNotificationsAsRead();
    }
  }, [isAuthenticated, user?.id, markJoinLeaveNotificationsAsRead]);

  // リアルタイム更新: party-updateイベントを受信したらパーティ情報を更新
  useRealtime(
    {
      'party-update': useCallback((data: unknown) => {
        const eventData = data as { partyId?: string; action?: string };
        // このパーティに関連するイベントの場合のみ更新
        if (eventData.partyId === partyId) {
          void Promise.all([
            refetchPartyStatus(),
            refetchParties()
          ]);

          // 入退室イベントの場合は通知を既読化
          if (eventData.action === 'member_joined' || eventData.action === 'member_left' || eventData.action === 'host_left') {
            void markJoinLeaveNotificationsAsRead();
          }
        }
      }, [partyId, refetchPartyStatus, refetchParties, markJoinLeaveNotificationsAsRead]),
    },
    isAuthenticated
  )
  
  // 指定されたpartyIdに対応するパーティを取得
  const rawParty = parties.find(p => p.id === partyId)
  
  if (!rawParty) {
    // パーティが見つからない場合のデバッグ情報
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
      // eslint-disable-next-line no-console
      console.warn('[PartyStatusManager] Party not found', {
        partyId,
        partiesCount: parties.length,
        partyIds: parties.map(p => p.id),
        parties: parties.map(p => ({ id: p.id, hostId: p.hostId, gameTitle: p.gameTitle }))
      });
    }
    return null;
  }

  // rawPartyは既にPartyWithDetails型（string日付、host/members含む）なので型変換不要
  const party: PartyWithStringDates = rawParty as unknown as PartyWithStringDates;

  // 超シンプルな判定：hasBeenEstablishedがtrueならID交換画面、それ以外は待機画面
  const showIdExchange = party.hasBeenEstablished

  // すべてのゲームで共通PartyCardを使用
  const PartyCardComponent = PartyCard
  
  const partyCard = (
    <div className="mt-4 -mx-5 md:mx-0 md:flex md:justify-center">
      <div className="w-full md:max-w-md">
        <PartyCardComponent
          party={party}
          {...(user?.id ? { currentUserId: user.id } : {})}
          className="w-full"
        />
      </div>
    </div>
  );

  // 退出確認モーダルを表示
  const handleShowLeaveConfirmation = () => {
    setIsLeaveConfirmDialogOpen(true);
  };

  // パーティ退出処理（確認モーダルの「退出する」ボタンから呼ばれる）
  const handleConfirmLeave = async () => {
    setIsLeaving(true);
    try {
      const token = await getAuthToken();
      
      const response = await fetch(`/api/party/${partyId}/leave`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || '退出に失敗しました');
      }
      
      // 確認ダイアログを閉じる
      setIsLeaveConfirmDialogOpen(false);
      
      // 退出成功 → 即座にUI更新（成立済み・未成立に関わらず）
      await Promise.all([
        refetchPartyStatus(),
        refetchParties()
      ]);
      
      // 退出完了メッセージ
      toast.success('パーティから退出しました');
      
    } catch (error) {
      toast.error('退出に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setIsLeaving(false);
    }
  };

  // 退出確認モーダル（成立済み・待機中共通）
  const leaveDialog = (
    <Dialog open={isLeaveConfirmDialogOpen} onOpenChange={setIsLeaveConfirmDialogOpen}>
      <DialogContent className="max-w-lg p-6">
        <DialogTitle className="text-lg font-semibold text-center">
          このパーティから退出しますか？
        </DialogTitle>
        <DialogDescription className="text-center text-muted-foreground mb-6">
          退出すると、このパーティに参加できなくなります。
        </DialogDescription>
        
        <div className="flex flex-col gap-3">
          <Button 
            onClick={handleConfirmLeave}
            className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/80"
            disabled={isLeaving}
          >
            {isLeaving ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>退出中...</span>
              </div>
            ) : (
              '退出する'
            )}
          </Button>
          <Button 
            onClick={() => setIsLeaveConfirmDialogOpen(false)}
            variant="outline"
            className="w-full"
            disabled={isLeaving}
          >
            キャンセル
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (showIdExchange) {
    return (
      <>
        <PartyIdExchangeCard
          party={party}
          currentUserId={user?.id || ''}
          onLeaveParty={handleShowLeaveConfirmation}
          partyCard={partyCard}
        />
        {leaveDialog}
      </>
    )
  }

  return (
    <>
      <PartyWaitingCard
        party={party}
        onLeaveParty={handleShowLeaveConfirmation}
        partyCard={partyCard}
      />
      {leaveDialog}
    </>
  )
}
