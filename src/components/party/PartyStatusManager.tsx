'use client'

import PartyWaitingCard from './PartyWaitingCard'
import PartyIdExchangeCard from './PartyIdExchangeCard'
import type { Party } from '@/types/schema'

interface PartyStatusManagerProps {
  party: Party
  currentUserId: string
  onLeaveParty: (skipConfirmation?: boolean) => void
}

export default function PartyStatusManager({ 
  party, 
  currentUserId, 
  onLeaveParty 
}: PartyStatusManagerProps) {
  // アクティブメンバー数を計算
  const activeMembers = party.members?.filter(member => 
    member.leftAt === null || member.leftAt === undefined
  ) || []
  const activeMemberCount = activeMembers.length

  // 開始時間の判定
  const isStartTimeReached = () => {
    const startDate = new Date(party.startAt);
    const now = new Date();
    const diffMinutes = Math.floor((startDate.getTime() - now.getTime()) / (1000 * 60));
    return diffMinutes <= 5; // 5分以内なら「今すぐ」と判定
  }

  // パーティ成立判定
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers
  const isPartialParty = !party.requireFull && activeMemberCount >= 2
  const isPartyEstablished = (isFullParty || isPartialParty) && isStartTimeReached()

  // パーティが成立している場合はID交換画面
  if (isPartyEstablished) {
    return (
      <PartyIdExchangeCard
        party={party}
        currentUserId={currentUserId}
        onLeaveParty={onLeaveParty}
      />
    )
  }

  // それ以外は待機画面（開始時間待ち or パーティ成立待ち）
  return (
    <PartyWaitingCard
      party={party}
      currentUserId={currentUserId}
      onLeaveParty={onLeaveParty}
    />
  )
}
