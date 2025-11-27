/**
 * SoloSqマッチング処理の共通ロジック
 * マッチング開始APIとCronバッチ処理の両方から使用
 */

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { findMatchingUsers, createMatchGroup } from '@/lib/solosq/matching';
import { sendEventToUsers } from '@/lib/realtime';

/**
 * マッチング処理を実行
 * @returns マッチング成立数
 */
export async function processMatching(): Promise<number> {
  // 期限切れの待機を削除
  const expiredCount = await prisma.soloSqMatchQueue.updateMany({
    where: {
      status: 'waiting',
      expiresAt: {
        lt: new Date()
      }
    },
    data: {
      status: 'expired'
    }
  });

  if (expiredCount.count > 0) {
    logger.info(`Expired ${expiredCount.count} SoloSq match queues`);
  }

  // 待機中のキューを取得（同じゲーム・モード・開始時刻でグループ化）
  const waitingQueues = await prisma.soloSqMatchQueue.findMany({
    where: {
      status: 'waiting',
      expiresAt: {
        gt: new Date()
      }
    },
    orderBy: {
      createdAt: 'asc' // 古い順に処理
    }
  });

  if (waitingQueues.length === 0) {
    return 0;
  }

  // ゲーム・モード・開始時刻でグループ化
  const queueGroups = new Map<string, typeof waitingQueues>();
  
  for (const queue of waitingQueues) {
    // 開始時刻を15分刻みに丸める（マッチング条件の一致判定用）
    const startTimeRounded = new Date(queue.startTime);
    startTimeRounded.setMinutes(Math.floor(startTimeRounded.getMinutes() / 15) * 15);
    startTimeRounded.setSeconds(0);
    startTimeRounded.setMilliseconds(0);
    
    const groupKey = `${queue.gameId}:${queue.modeId}:${startTimeRounded.toISOString()}:${queue.maxMembers}`;
    
    if (!queueGroups.has(groupKey)) {
      queueGroups.set(groupKey, []);
    }
    queueGroups.get(groupKey)!.push(queue);
  }

  let matchedCount = 0;

  // 各グループでマッチングを実行
  for (const [_groupKey, queues] of queueGroups.entries()) {
    if (queues.length < 2) continue; // 最低2人必要

    // 処理済みのキューを追跡
    const processedQueueIds = new Set<string>();

    for (const queue of queues) {
      // 既に処理済みの場合はスキップ
      if (processedQueueIds.has(queue.id)) continue;

      // マッチング可能なユーザーを検索
      const availableQueues = queues.filter(q => 
        !processedQueueIds.has(q.id) && q.id !== queue.id
      );
      
      const matchingUsers = findMatchingUsers(queue, availableQueues);
      
      if (matchingUsers.length === 0) continue;

      // マッチンググループを作成（queue + matchingUsers）
      const allCandidates = [queue, ...matchingUsers];
      const matchResult = createMatchGroup(allCandidates);

      if (matchResult.matched && matchResult.matchedUsers.length >= queue.maxMembers) {
        // マッチング成立！
        const matchedUsers = matchResult.matchedUsers.slice(0, queue.maxMembers);
        
        // ホストをランダムに選択
        const randomHost = matchedUsers[Math.floor(Math.random() * matchedUsers.length)]!;
        
        // パーティを作成
        const createdParty = await prisma.party.create({
          data: {
            hostId: randomHost.userId,
            creatorId: randomHost.userId,
            gameTitle: queue.gameId,
            type: queue.modeId,
            startAt: queue.startTime,
            requireFull: true,
            maxMembers: queue.maxMembers,
            acceptedDevices: queue.acceptedDevices,
            rankRange: queue.modeId === 'rank' ? queue.rankRange : [],
            vcTool: queue.vcTool,
            message: 'SoloSq枠',
            isSoloSq: true,
            isFullConfirmed: false,
            partyStatus: 'open',
            recruitmentStatus: 'available',
            terminationReason: null,
            isRated: false,
            hasBeenEstablished: true,
            establishedAt: new Date(),
            styleTags: queue.styleTags,
            ageGroup: queue.ageGroup || null,
            roles: queue.roles || [],
            // 全員をメンバーとして追加
            members: {
              create: matchedUsers.map(u => ({
                userId: u.userId,
                joinedAt: new Date(),
                roles: u.roles || []
              }))
            }
          }
        });

        // キューを「matched」に更新し、パーティIDを記録
        const queueIds = matchedUsers.map(u => u.id);
        await prisma.soloSqMatchQueue.updateMany({
          where: {
            id: { in: queueIds }
          },
          data: {
            status: 'matched',
            matchedPartyId: createdParty.id
          }
        });

        // ユーザーのゲームプロフィールを更新
        const userIds = matchedUsers.map(u => u.userId);
        await Promise.all(userIds.map(userId => 
          prisma.userGameProfile.update({
            where: { userId },
            data: {
              joinedPartyCount: { increment: 1 },
              joinedPartyIds: { push: createdParty.id },
              updatedAt: new Date()
            }
          }).catch(() => {
            // エラーは無視（プロフィールが存在しない場合など）
          })
        ));

        // 処理済みとしてマーク
        matchedUsers.forEach(u => processedQueueIds.add(u.id));
        
        matchedCount++;
        
        logger.info('SoloSq match found and party created', {
          queueIds,
          partyId: createdParty.id,
          gameId: queue.gameId,
          modeId: queue.modeId,
          memberCount: matchedUsers.length
        });

        // 全メンバーに通知を作成
        const notificationPromises = userIds.map(userId => 
          prisma.notification.create({
            data: {
              userId,
              type: 'solosq_match_success',
              title: 'SoloSqマッチング成立！',
              body: 'マッチングが成立しました。パーティに参加しました。',
              linkUrl: `/home/participating`,
              category: 'party',
              priority: 3, // 高優先度
              metadata: {
                partyId: createdParty.id,
                gameTitle: queue.gameId,
                modeId: queue.modeId,
                memberCount: matchedUsers.length
              },
              createdAt: new Date()
            }
          })
        );

        const notifications = await Promise.all(notificationPromises);

        // リアルタイム通知を送信（通知レコードと一緒に）
        notifications.forEach((notification) => {
          sendEventToUsers([notification.userId], {
            type: 'notification',
            data: {
              id: notification.id,
              userId: notification.userId,
              type: notification.type,
              title: notification.title,
              body: notification.body,
              linkUrl: notification.linkUrl,
              isRead: notification.isRead,
              createdAt: notification.createdAt.toISOString(),
              priority: notification.priority,
              category: notification.category,
              metadata: notification.metadata,
              expiresAt: notification.expiresAt?.toISOString()
            }
          });
        });

        // マッチング成立のリアルタイムイベントも送信（既存のクライアント側の処理との互換性のため）
        await sendEventToUsers(userIds, {
          type: 'match',
          data: {
            type: 'solosq_match_success',
            partyId: createdParty.id,
            message: 'マッチングが成立しました！'
          }
        });
      }
    }
  }

  return matchedCount;
}

