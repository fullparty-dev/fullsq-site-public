'use client'

import PartyCard from '@/components/game/PartyCard'
import type { PartyStatusManagerProps } from '@/types/schema'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

export default function PartyStatusManager({ 
  partyId: _partyId
}: PartyStatusManagerProps) {
  // 超シンプルな判定：hasBeenEstablishedがtrueならID交換画面、それ以外は待機画面
  const showIdExchange = false; // partyが削除されたため常にfalse

  // すべてのゲームで共通PartyCardを使用
  const PartyCardComponent = PartyCard;

  // パーティカードを共通で作成
  const partyCard = (
    <div className="mt-4 -mx-5 md:mx-0 md:flex md:justify-center">
      <div className="w-full md:max-w-md">
        <PartyCardComponent
          party={{} as any} // eslint-disable-line @typescript-eslint/no-explicit-any
          className="w-full"
        />
      </div>
    </div>
  );

  if (showIdExchange) {
    return (
      <PartyIdExchangeCard
        party={{} as any} // eslint-disable-line @typescript-eslint/no-explicit-any
        currentUserId=""
        onLeaveParty={() => {}}
        partyCard={partyCard}
        isEvaluating={false}
      />
    )
  }

  return (
    <PartyWaitingCard
      party={{} as any} // eslint-disable-line @typescript-eslint/no-explicit-any
      onLeaveParty={() => {}}
    />
  )
}
