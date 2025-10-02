import type { Party, PartyMember } from '@/types/schema'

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
    hasBeenEstablished: prismaParty.hasBeenEstablished,
    members: prismaParty.members?.map(transformPartyMemberFromPrisma) || []
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function transformPartyMemberFromPrisma(prismaMember: any): PartyMember {
  return {
    id: prismaMember.id,
    partyId: prismaMember.partyId,
    userId: prismaMember.userId,
    joinedAt: prismaMember.joinedAt instanceof Date ? prismaMember.joinedAt.toISOString() : prismaMember.joinedAt,
    leftAt: prismaMember.leftAt instanceof Date ? prismaMember.leftAt.toISOString() : prismaMember.leftAt,
    user: prismaMember.user
  }
}

/**
 * 自分が遭遇した人全員を取得する
 * @param party パーティ情報
 * @param currentUserId 現在のユーザーID
 * @returns 遭遇した人全員のリスト
 */
export function getEncounteredMembers(party: Party, currentUserId: string): PartyMember[] {
  if (!party.members) return [];
  
  const myMemberRecord = party.members.find(member => member.userId === currentUserId);
  if (!myMemberRecord) return [];
  
  const myJoinedAt = new Date(myMemberRecord.joinedAt);
  const myLeftAt = myMemberRecord.leftAt ? new Date(myMemberRecord.leftAt) : null;
  
  return party.members.filter(member => {
    if (member.userId === currentUserId) return false; // 自分は除外
    
    const memberJoinedAt = new Date(member.joinedAt);
    const memberLeftAt = member.leftAt ? new Date(member.leftAt) : null;
    
    // 自分が参加した時点で既にいた人（自分より前に参加）
    if (memberJoinedAt <= myJoinedAt) {
      // 自分が参加した時点で既にいた人 = 遭遇した
      // ただし、自分が参加する前に退出した人は遭遇していない
      if (memberLeftAt && memberLeftAt <= myJoinedAt) {
        // 自分が参加する前に退出した人 = 遭遇していない
        return false;
      }
      // 自分が参加した時点でまだ参加中だった人 = 遭遇した
      return true;
    }
    
    // 自分が参加中に参加した人
    if (memberJoinedAt > myJoinedAt) {
      // 自分がまだ参加中だった時に参加した人 = 遭遇した
      if (!myLeftAt || memberJoinedAt <= myLeftAt) {
        return true;
      }
      // 自分が退出した後に参加した人 = 遭遇していない
      return false;
    }
    
    return false;
  });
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
