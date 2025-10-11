'use client'

import PartyCard from '@/components/game/PartyCard'
import { useAuth } from '@/hooks/useAuth'
import { useParties } from '@/hooks/useParticipatingParties'
import type { PartyStatusManagerProps, PartyWithStringDates } from '@/types/schema'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

export default function PartyStatusManager({ 
  partyId
}: PartyStatusManagerProps) {
  const { user } = useAuth()
  const { parties } = useParties()
  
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

  if (showIdExchange) {
    return (
      <PartyIdExchangeCard
        party={party}
        currentUserId={user?.id || ''}
        onLeaveParty={() => {}}
        partyCard={partyCard}
        isEvaluating={false}
      />
    )
  }

  return (
    <PartyWaitingCard
      party={party}
      onLeaveParty={() => {}}
      partyCard={partyCard}
    />
  )
}
