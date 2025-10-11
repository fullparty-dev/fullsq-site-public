'use client'

import { useState } from 'react'
import PartyCard from '@/components/game/PartyCard'
import { useAuth } from '@/hooks/useAuth'
import { useParties } from '@/hooks/useParticipatingParties'
import { usePartyStatus } from '@/hooks/usePartyStatus'
import type { PartyStatusManagerProps, PartyWithStringDates } from '@/types/schema'
import { useToast } from '@/components/ui/toast'
import { getAuthToken } from '@/lib/auth'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

export default function PartyStatusManager({ 
  partyId
}: PartyStatusManagerProps) {
  const { user } = useAuth()
  const { parties, refetch: refetchPartiesRaw } = useParties()
  const { refetch: refetchPartyStatus } = usePartyStatus()
  const toast = useToast()
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false)
  
  // 型安全なrefetch関数
  const refetchParties = async () => {
    await refetchPartiesRaw();
  }
  
  // 指定されたpartyIdに対応するパーティを取得
  const rawParty = parties.find(p => p.id === partyId)
  
  if (!rawParty) {
    return null // パーティが見つからない場合は何も表示しない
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
      if (data.requiresEvaluation) {
        toast.success('パーティから退出しました。マッチ履歴から評価できます。');
      } else {
        toast.success('パーティから退出しました');
      }
      
    } catch (error) {
      toast.error('退出に失敗しました', error instanceof Error ? error.message : undefined);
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
          {party.hasBeenEstablished
            ? '退出後、マッチ履歴から一緒にプレイしたメンバーを評価できます。'
            : '退出すると、このパーティに参加できなくなります。'
          }
        </DialogDescription>
        
        <div className="flex flex-col gap-3">
          <Button 
            onClick={handleConfirmLeave}
            className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/80"
          >
            退出する
          </Button>
          <Button 
            onClick={() => setIsLeaveConfirmDialogOpen(false)}
            variant="outline"
            className="w-full"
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
          onRefresh={refetchParties}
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
        onRefresh={refetchParties}
      />
      {leaveDialog}
    </>
  )
}
