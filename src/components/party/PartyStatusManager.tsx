'use client'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'
import PartyCard from '@/components/game/common/PartyCard'
import PartyCardApex from '@/components/game/apex/PartyCard'
import type { Party } from '@/types/schema'

interface PartyStatusManagerProps {
  party: Party
  currentUserId: string
  onLeaveParty: (skipConfirmation?: boolean) => void
  isEvaluating?: boolean
}

export default function PartyStatusManager({ 
  party, 
  currentUserId, 
  onLeaveParty,
  isEvaluating = false
}: PartyStatusManagerProps) {
  // 超シンプルな判定：hasBeenEstablishedがtrueならID交換画面、それ以外は待機画面
  const showIdExchange = party.hasBeenEstablished === true

  // ゲームに応じたパーティカードコンポーネントを取得
  const getPartyCardComponent = (gameTitle?: string) => {
    switch (gameTitle) {
      case 'apex':
        return PartyCardApex;
      default:
        return PartyCard;
    }
  };

  const PartyCardComponent = getPartyCardComponent(party.gameTitle);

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
