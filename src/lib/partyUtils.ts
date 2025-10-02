import type { Party, PartyMember } from '@prisma/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformPartyFromPrisma(prismaParty: any): Party {
  return {
    id: prismaParty.id,
    hostId: prismaParty.hostId,
    creatorId: prismaParty.creatorId,
    gameTitle: prismaParty.gameTitle,
    type: prismaParty.type,
    startAt: prismaParty.startAt instanceof Date ? prismaParty.startAt.toISOString() : prismaParty.startAt,
    requireFull: prismaParty.requireFull,
    maxMembers: prismaParty.maxMembers,
    acceptedDevices: prismaParty.acceptedDevices,
    rankRange: prismaParty.rankRange,
    vcTool: prismaParty.vcTool,
    message: prismaParty.message,
    createdAt: prismaParty.createdAt instanceof Date ? prismaParty.createdAt.toISOString() : prismaParty.createdAt,
    updatedAt: prismaParty.updatedAt instanceof Date ? prismaParty.updatedAt.toISOString() : prismaParty.updatedAt,
    isFullConfirmed: prismaParty.isFullConfirmed,
    partyStatus: prismaParty.partyStatus as 'open' | 'closed',
    recruitmentStatus: prismaParty.recruitmentStatus as 'available' | 'full' | null,
    terminationReason: prismaParty.terminationReason as 'ended' | 'cancelled' | 'disbanded' | null,
    endedAt: prismaParty.endedAt instanceof Date ? prismaParty.endedAt.toISOString() : prismaParty.endedAt,
    isRated: prismaParty.isRated,
    deletedAt: prismaParty.deletedAt instanceof Date ? prismaParty.deletedAt.toISOString() : prismaParty.deletedAt,
    styleTags: prismaParty.styleTags,
    ageGroup: prismaParty.ageGroup,
    roles: prismaParty.roles,
    hasBeenEstablished: prismaParty.hasBeenEstablished
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformPartyMemberFromPrisma(prismaMember: any): PartyMember {
  return {
    id: prismaMember.id,
    partyId: prismaMember.partyId,
    userId: prismaMember.userId,
    roles: prismaMember.roles || [],
    joinedAt: prismaMember.joinedAt instanceof Date ? prismaMember.joinedAt.toISOString() : prismaMember.joinedAt,
    leftAt: prismaMember.leftAt instanceof Date ? prismaMember.leftAt.toISOString() : prismaMember.leftAt
  }
}

/**
 * 自分が遭遇した人全員を取得する
 * @param party パーティ情報
 * @param currentUserId 現在のユーザーID
 * @returns 遭遇した人全員のリスト
 */
export function getEncounteredMembers(_party: Party, _currentUserId: string): PartyMember[] {
  // 注意: Party型にmembersプロパティが存在しないため、現在は空配列を返す
  return [];
}

/**
 * PrismaのParty型をフロントエンドのParty型に変換する
 * @param prismaParty Prismaから取得したパーティデータ
 * @returns フロントエンド用のParty型
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function convertPrismaPartyToParty(prismaParty: any): Party {
  return {
    ...prismaParty,
    startAt: prismaParty.startAt instanceof Date ? prismaParty.startAt.toISOString() : prismaParty.startAt,
    createdAt: prismaParty.createdAt instanceof Date ? prismaParty.createdAt.toISOString() : prismaParty.createdAt,
    updatedAt: prismaParty.updatedAt instanceof Date ? prismaParty.updatedAt.toISOString() : prismaParty.updatedAt,
    endedAt: prismaParty.endedAt instanceof Date ? prismaParty.endedAt.toISOString() : prismaParty.endedAt,
    deletedAt: prismaParty.deletedAt instanceof Date ? prismaParty.deletedAt.toISOString() : prismaParty.deletedAt,
  };
}

/**
 * パーティの成立判定を行う
 * @param party パーティ情報
 * @param activeMemberCount アクティブメンバー数
 * @returns 成立しているかどうか
 */
export function isPartyEstablished(party: Party, activeMemberCount: number): boolean {
  // 開始時刻の判定
  const startDate = new Date(party.startAt);
  const now = new Date();
  const diffMinutes = Math.floor((startDate.getTime() - now.getTime()) / (1000 * 60));
  const isStartTimeReached = diffMinutes <= 5;
  
  // フルパーティの成立判定（開始時刻が来ている必要がある）
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers && isStartTimeReached;
  
  // 部分パーティの成立判定（開始時刻が来ている必要がある）
  const isPartialParty = !party.requireFull && activeMemberCount >= 2 && isStartTimeReached;
  
  return isFullParty || isPartialParty;
}
