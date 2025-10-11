'use client'

import { useState } from 'react'
import PartyCard from '@/components/game/PartyCard'
import { useAuth } from '@/hooks/useAuth'
import { useParties } from '@/hooks/useParticipatingParties'
import { usePartyStatus } from '@/hooks/usePartyStatus'
import type { PartyStatusManagerProps, PartyWithStringDates } from '@/types/schema'
import { useToast } from '@/components/ui/toast'
import { getAuthToken } from '@/lib/auth'
import PartyEvaluationModal from './PartyEvaluationModal'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

export default function PartyStatusManager({ 
  partyId
}: PartyStatusManagerProps) {
  const { user } = useAuth()
  const { parties, refetch: refetchParties } = useParties()
  const { refetch: refetchPartyStatus } = usePartyStatus()
  const toast = useToast()
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false)
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false)
  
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

  // パーティ退出処理
  const handleLeaveParty = async (skipConfirmation = false) => {
    if (!skipConfirmation) {
      // 確認ダイアログを表示
      setIsLeaveConfirmDialogOpen(true);
      return;
    }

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
      
      if (!response.ok) throw new Error(data.error || '退出に失敗しました');
      
      // 確認ダイアログを閉じる
      setIsLeaveConfirmDialogOpen(false);
      
      // 成功時のUI更新
      await Promise.all([
        refetchPartyStatus(),
        refetchParties()
      ]);
      
      // 成立済みパーティの場合は評価モーダルを表示
      if (party.hasBeenEstablished) {
        setIsEvaluationModalOpen(true);
      } else {
        toast.success('パーティから退出しました');
      }
      
    } catch (error) {
      toast.error('退出に失敗しました', error instanceof Error ? error.message : undefined);
    }
  };

  if (showIdExchange) {
    return (
      <>
        <PartyIdExchangeCard
          party={party}
          currentUserId={user?.id || ''}
          onLeaveParty={handleLeaveParty}
          partyCard={partyCard}
          isEvaluating={isEvaluationModalOpen}
        />
        
        {isEvaluationModalOpen && (
          <PartyEvaluationModal
            partyId={partyId}
            onClose={() => {
              setIsEvaluationModalOpen(false);
            }}
            onEvaluationComplete={async () => {
              setIsEvaluationModalOpen(false);
              await refetchParties();
            }}
          />
        )}
      </>
    )
  }

  return (
    <>
      <PartyWaitingCard
        party={party}
        onLeaveParty={handleLeaveParty}
        partyCard={partyCard}
      />
      
      {/* 退出確認モーダル */}
      <Dialog open={isLeaveConfirmDialogOpen} onOpenChange={setIsLeaveConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            {party.hasBeenEstablished
              ? 'パーティを終了しますか？'
              : 'このパーティから退出しますか？'
            }
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            {party.hasBeenEstablished
              ? 'パーティから退出すると、一緒にプレイしたメンバーを評価できます。'
              : '退出すると、このパーティに参加できなくなります。'
            }
          </DialogDescription>
          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => handleLeaveParty(true)}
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
    </>
  )
}
