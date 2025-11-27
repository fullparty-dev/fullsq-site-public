/**
 * SoloSqマッチングアルゴリズム
 */

import type { SoloSqMatchQueue } from '@prisma/client';

export interface MatchResult {
  matched: boolean;
  matchedUsers: SoloSqMatchQueue[];
  reason?: string;
}

/**
 * ランク範囲が重なる部分があるかチェック
 */
export function hasRankRangeOverlap(
  rankRange1: string[],
  rankRange2: string[],
  _gameId: string
): boolean {
  if (rankRange1.length === 0 || rankRange2.length === 0) {
    return true; // ランク範囲が指定されていない場合はマッチ可能
  }

  // 共通するrankIdがあるかチェック
  return rankRange1.some(rankId => rankRange2.includes(rankId));
}

// プレイスタイル・年齢は入力させない方針のため、時間による緩和ロジックは不要
// この関数は削除（使用されていない）

/**
 * マッチング条件をチェック
 * 
 * プレイスタイル・年齢スタンスは完全一致が必要（緩和なし）
 */
export function checkMatchingConditions(
  queue1: SoloSqMatchQueue,
  queue2: SoloSqMatchQueue,
  _waitTime: number // ミリ秒（現在は使用しないが、将来の拡張のために保持）
): boolean {
  // 基本条件: ゲーム、モード、開始時刻が一致
  if (queue1.gameId !== queue2.gameId) return false;
  if (queue1.modeId !== queue2.modeId) return false;
  
  // 開始時刻の一致チェック（15分以内の差を許容）
  const timeDiff = Math.abs(queue1.startTime.getTime() - queue2.startTime.getTime());
  if (timeDiff > 15 * 60 * 1000) return false; // 15分以上差がある場合は不一致

  // デバイスの一致（少なくとも1つ共通）
  const hasCommonDevice = queue1.acceptedDevices.some(device => 
    queue2.acceptedDevices.includes(device)
  );
  if (!hasCommonDevice) return false;

  // VCツールの一致
  if (queue1.vcTool !== queue2.vcTool) return false;

  // 最大メンバー数の一致
  if (queue1.maxMembers !== queue2.maxMembers) return false;

  // ランク範囲の重複チェック（ランクモードの場合のみ）
  if (queue1.modeId === 'rank' && queue2.modeId === 'rank') {
    if (!hasRankRangeOverlap(queue1.rankRange, queue2.rankRange, queue1.gameId)) {
      return false;
    }
  }

  // プレイスタイルの一致チェック（緩和なし = 完全一致）
  const styleTags1 = queue1.styleTags || [];
  const styleTags2 = queue2.styleTags || [];
  if (styleTags1.length === 0 || styleTags2.length === 0) {
    return false;
  }
  // 両方が「おまかせ」の場合、または同じスタイルタグを持つ場合のみマッチ
  const hasCommonStyle = styleTags1.some(tag => styleTags2.includes(tag));
  if (!hasCommonStyle) {
    return false;
  }

  // 年齢スタンスの一致チェック（緩和なし = 完全一致）
  if (queue1.ageGroup !== queue2.ageGroup) {
    return false;
  }

  return true;
}

/**
 * マッチング可能なユーザーを検索
 */
export function findMatchingUsers(
  currentQueue: SoloSqMatchQueue,
  allQueues: SoloSqMatchQueue[]
): SoloSqMatchQueue[] {
  const waitTime = Date.now() - currentQueue.createdAt.getTime();
  const matchingUsers: SoloSqMatchQueue[] = [];

  for (const queue of allQueues) {
    // 自分自身は除外
    if (queue.id === currentQueue.id || queue.userId === currentQueue.userId) {
      continue;
    }

    // マッチング条件をチェック
    if (checkMatchingConditions(currentQueue, queue, waitTime)) {
      matchingUsers.push(queue);
    }
  }

  return matchingUsers;
}

/**
 * マッチンググループを作成（maxMembers人集める）
 */
export function createMatchGroup(
  queues: SoloSqMatchQueue[]
): MatchResult {
  if (queues.length === 0) {
    return { matched: false, matchedUsers: [], reason: 'マッチング対象がありません' };
  }

  // 最初のキューを基準にグループを作成
  const baseQueue = queues[0]!;
  const group: SoloSqMatchQueue[] = [baseQueue];
  const waitTime = Date.now() - baseQueue.createdAt.getTime();

  // 残りのキューからマッチング可能なユーザーを追加
  for (const queue of queues.slice(1)) {
    if (checkMatchingConditions(baseQueue, queue, waitTime)) {
      group.push(queue);
      
      // maxMembersに達したら終了
      if (group.length >= baseQueue.maxMembers) {
        break;
      }
    }
  }

  // maxMembersに達した場合のみマッチング成立
  if (group.length >= baseQueue.maxMembers) {
    return {
      matched: true,
      matchedUsers: group
    };
  }

  return {
    matched: false,
    matchedUsers: group,
    reason: `まだ${baseQueue.maxMembers - group.length}人必要です`
  };
}


