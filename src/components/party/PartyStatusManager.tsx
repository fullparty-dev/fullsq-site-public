'use client'

import PartyCard from '@/components/game/PartyCard'
import { useAuth } from '@/hooks/useAuth'
import { useParties } from '@/hooks/useParticipatingParties'
import type { Party } from '@prisma/client'
import type { PartyStatusManagerProps, PartyWithStringDates } from '@/types/schema'

import PartyIdExchangeCard from './PartyIdExchangeCard'
import PartyWaitingCard from './PartyWaitingCard'

// APIから取得したパーティデータの型（host、membersを含む可能性がある）
type PartyWithRelations = Party & {
  host?: {
    id: string;
    name: string;
    displayID: string;
    avatarUrl?: string;
  };
  members?: Array<{
    id: string;
    userId: string;
    user: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
    };
  }>;
}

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

  // startAtを文字列に変換（Date型の場合）
  // また、PartyCardに必要なプロパティを追加
  const rawPartyWithMembers = rawParty as PartyWithRelations
  
  // Prismaの型からDate型とnull可能なプロパティを除外してから再構築
  const { startAt: _startAt, createdAt: _createdAt, updatedAt: _updatedAt, endedAt: _endedAt, deletedAt: _deletedAt, partyStatus: _partyStatus, recruitmentStatus: _recruitmentStatus, ageGroup: _ageGroup, roles: _roles, ...restParty } = rawParty;
  
  const party: PartyWithStringDates = {
    ...restParty,
    startAt: typeof rawParty.startAt === 'string' 
      ? rawParty.startAt 
      : rawParty.startAt instanceof Date 
        ? rawParty.startAt.toISOString() 
        : String(rawParty.startAt),
    createdAt: typeof rawParty.createdAt === 'string'
      ? rawParty.createdAt
      : rawParty.createdAt instanceof Date
        ? rawParty.createdAt.toISOString()
        : String(rawParty.createdAt),
    updatedAt: typeof rawParty.updatedAt === 'string'
      ? rawParty.updatedAt
      : rawParty.updatedAt instanceof Date
        ? rawParty.updatedAt.toISOString()
        : String(rawParty.updatedAt),
    endedAt: rawParty.endedAt
      ? typeof rawParty.endedAt === 'string'
        ? rawParty.endedAt
        : rawParty.endedAt instanceof Date
          ? rawParty.endedAt.toISOString()
          : String(rawParty.endedAt)
      : null,
    deletedAt: rawParty.deletedAt
      ? typeof rawParty.deletedAt === 'string'
        ? rawParty.deletedAt
        : rawParty.deletedAt instanceof Date
          ? rawParty.deletedAt.toISOString()
          : String(rawParty.deletedAt)
      : null,
    host: rawPartyWithMembers.host || {
      id: rawParty.hostId,
      name: 'ホスト',
      displayID: 'host'
    },
    members: rawPartyWithMembers.members || [],
    memberCount: rawPartyWithMembers.members?.length || 0,
    partyStatus: (rawParty.partyStatus || 'open') as 'open' | 'closed',
    recruitmentStatus: (rawParty.recruitmentStatus || 'available') as 'available' | 'full',
    ...(rawParty.ageGroup && { ageGroup: rawParty.ageGroup }),
    ...(rawParty.roles && { roles: rawParty.roles })
  }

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
