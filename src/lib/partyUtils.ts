import type { Party, PartyMember } from '@prisma/client'

// Note: この関数はDate型をstring型に変換するため、戻り値の型は実際には異なります
// 返り値の型は保守性のため型推論に任せています
export function transformPartyFromPrisma(prismaParty: Party) {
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

// Note: この関数はDate型をstring型に変換するため、戻り値の型は実際には異なります
export function transformPartyMemberFromPrisma(prismaMember: PartyMember) {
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
 * @param party パーティ情報（membersプロパティを含む）
 * @param currentUserId 現在のユーザーID
 * @returns 遭遇した人全員のリスト
 */
export function getEncounteredMembers(
  party: { members?: Array<{ userId: string; joinedAt: Date | string; leftAt?: Date | string | null }> },
  currentUserId: string
): PartyMember[] {
  if (!party?.members) {
    return [];
  }

  // 自分のメンバー情報を取得
  const myMember = party.members.find(m => m.userId === currentUserId);
  if (!myMember) {
    return [];
  }

  const myJoinedAt = new Date(myMember.joinedAt).getTime();
  const myLeftAt = myMember.leftAt ? new Date(myMember.leftAt).getTime() : Date.now();

  // 遭遇したメンバーをフィルタリング
  // 注意: この関数は実際には遭遇したメンバーのIDリストを返すために使用されるため、
  // 完全なPartyMember型ではなく、簡略化された形式を返す
  return party.members.filter(member => {
    // 自分を除外
    if (member.userId === currentUserId) return false;

    // 相手の在籍期間
    const theirJoinedAt = new Date(member.joinedAt).getTime();
    const theirLeftAt = member.leftAt ? new Date(member.leftAt).getTime() : Date.now();

    // 期間が重複しているかチェック
    // [myJoinedAt, myLeftAt] と [theirJoinedAt, theirLeftAt] の重複
    const hasOverlap = myJoinedAt < theirLeftAt && theirJoinedAt < myLeftAt;

    return hasOverlap;
  }).map(member => ({
    id: member.userId,
    partyId: '',
    userId: member.userId,
    roles: [] as string[],
    joinedAt: typeof member.joinedAt === 'string' ? new Date(member.joinedAt) : member.joinedAt,
    leftAt: member.leftAt ? (typeof member.leftAt === 'string' ? new Date(member.leftAt) : member.leftAt) : null
  })) as unknown as PartyMember[];
}

/**
 * PrismaのParty型をフロントエンドのParty型に変換する
 * @param prismaParty Prismaから取得したパーティデータ
 * @returns フロントエンド用のParty型（Date型がstring型に変換されている）
 */
export function convertPrismaPartyToParty(prismaParty: Party) {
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
