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

  // 「今すぐ」パーティかどうかを判定
  const isNowParty = () => {
    const startDate = new Date(party.startAt);
    const now = new Date();
    const createdDate = new Date(party.createdAt);
    const minutesFromCreation = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60));
    const minutesFromStartTime = Math.abs(Math.floor((startDate.getTime() - createdDate.getTime()) / (1000 * 60)));
    
    // 作成から5分以内で、開始時間が作成時間に近い（3分以内）場合は「今すぐ」パーティと判定
    return minutesFromCreation <= 5 && minutesFromStartTime <= 3;
  };

  // パーティ成立判定
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers
  
  // 成立条件の判定
  let isPartyEstablished = false
  
  if (party.requireFull) {
    // フルパーティ待ちの場合: 参加者が揃えば成立
    isPartyEstablished = isFullParty
  } else {
    // スケジュール開始の場合: 開始時刻になれば成立
    // 即座開始の場合: 参加者が2人以上で成立
    const isScheduledParty = !isNowParty();
    if (isScheduledParty) {
      isPartyEstablished = isStartTimeReached()
    } else {
      // 即座開始の場合、参加者が2人以上で成立
      isPartyEstablished = activeMemberCount >= 2
    }
  }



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
