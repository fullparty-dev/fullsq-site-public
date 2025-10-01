'use client'

import PartyCard from '@/components/game/PartyCard'
import type { PartyStatusManagerProps } from '@/types/schema'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

export default function PartyStatusManager({ 
  party, 
  currentUserId, 
  onLeaveParty,
  isEvaluating = false
}: PartyStatusManagerProps) {
  // 超シンプルな判定：hasBeenEstablishedがtrueならID交換画面、それ以外は待機画面
  const showIdExchange = party.hasBeenEstablished === true

  // すべてのゲームで共通PartyCardを使用
  const PartyCardComponent = PartyCard;

  // パーティカードを共通で作成
  const partyCard = (
    <div className="mt-4 -mx-5 md:mx-0 md:flex md:justify-center">
      <div className="w-full md:max-w-md">
        <PartyCardComponent
          party={party}
          currentUserId={currentUserId}
          className="w-full"
        />
      </div>
    </div>
  );

  if (showIdExchange) {
    return (
      <PartyIdExchangeCard
        party={party}
        currentUserId={currentUserId}
        onLeaveParty={onLeaveParty}
        partyCard={partyCard}
        isEvaluating={isEvaluating}
      />
    )
  }

  return (
    <PartyWaitingCard
      party={party}
      currentUserId={currentUserId}
      onLeaveParty={onLeaveParty}
      partyCard={partyCard}
      isEvaluating={isEvaluating}
    />
  )
}
