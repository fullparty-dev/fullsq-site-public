import type { Party } from '@/types/schema';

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
