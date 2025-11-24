/**
 * リアルタイム通信（SSE）のユーティリティ
 * 
 * 接続管理とイベント送信を担当
 */

type RealtimeEventType = 'notification' | 'party-update' | 'dm' | 'match' | 'maintenance' | 'ban' | 'party-chat';

interface RealtimeEvent {
  type: RealtimeEventType;
  data: unknown;
}

// グローバルスコープで接続管理を行う（モジュールの再読み込みに対応）
// Node.jsのグローバルオブジェクトを使用して、モジュール間で接続状態を共有
declare global {
  var __realtime_connections: Map<string, ReadableStreamDefaultController<Uint8Array>[]> | undefined;
}

// グローバル接続マップを初期化（既に存在する場合は再利用）
if (!global.__realtime_connections) {
  global.__realtime_connections = new Map<string, ReadableStreamDefaultController<Uint8Array>[]>();
}

const connections = global.__realtime_connections;

/**
 * ユーザーのSSE接続を登録
 */
export function registerConnection(
  userId: string,
  controller: ReadableStreamDefaultController<Uint8Array>
): void {
  if (!connections.has(userId)) {
    connections.set(userId, []);
  }
  connections.get(userId)!.push(controller);
}

/**
 * ユーザーのSSE接続を削除
 */
export function removeConnection(
  userId: string,
  controller: ReadableStreamDefaultController<Uint8Array>
): void {
  const userConnections = connections.get(userId);
  if (!userConnections) {
    return;
  }

  const index = userConnections.indexOf(controller);
  if (index > -1) {
    userConnections.splice(index, 1);
  }

  if (userConnections.length === 0) {
    connections.delete(userId);
  }
}

/**
 * 特定のユーザーにイベントを送信
 */
export function sendEventToUser(userId: string, event: RealtimeEvent): void {
  const userConnections = connections.get(userId);

  if (!userConnections || userConnections.length === 0) {
    return;
  }

  const message = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;

  // 全ての接続に送信
  userConnections.forEach((controller) => {
    try {
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(message));
    } catch (_error) {
      // 接続が閉じられている場合は削除
      removeConnection(userId, controller);
    }
  });
}

/**
 * 複数のユーザーにイベントを送信
 */
export function sendEventToUsers(userIds: string[], event: RealtimeEvent): void {
  userIds.forEach((userId) => {
    sendEventToUser(userId, event);
  });
}

/**
 * 全接続ユーザーにイベントを送信
 */
export function sendEventToAllUsers(event: RealtimeEvent): void {
  connections.forEach((_userConnections, userId) => {
    sendEventToUser(userId, event);
  });
}

/**
 * 接続数を取得（デバッグ用）
 */
export function getConnectionCount(): number {
  let count = 0;
  connections.forEach((conns) => {
    count += conns.length;
  });
  return count;
}

/**
 * プロフィール更新時に、そのユーザーが参加しているパーティのメンバー全員に通知
 * 
 * @param userId プロフィールを更新したユーザーID
 * @param prisma Prismaクライアント（動的インポートで使用）
 */
export async function notifyPartyMembersOfProfileUpdate(userId: string): Promise<void> {
  try {
    // 動的インポートでPrismaを取得（循環依存を避けるため）
    const { prisma } = await import('@/lib/prisma');
    
    // ユーザーが参加しているアクティブなパーティを取得
    const participatingParties = await prisma.party.findMany({
      where: {
        OR: [
          { hostId: userId }, // ホストとして参加
          { 
            members: {
              some: {
                userId: userId,
                leftAt: null // 退出していないメンバーのみ
              }
            }
          } // メンバーとして参加
        ],
        partyStatus: 'open'
      },
      include: {
        members: {
          where: {
            leftAt: null // アクティブなメンバーのみ
          },
          select: {
            userId: true
          }
        }
      }
    });

    // 各パーティのメンバー全員に party-update イベントを送信
    const notifiedUserIds = new Set<string>();
    
    for (const party of participatingParties) {
      // ホストを含む全メンバーを取得
      const memberIds = new Set<string>();
      if (party.hostId) {
        memberIds.add(party.hostId);
      }
      party.members.forEach(member => {
        memberIds.add(member.userId);
      });

      // 自分以外のメンバー全員に通知
      memberIds.forEach(memberId => {
        if (memberId !== userId && !notifiedUserIds.has(memberId)) {
          notifiedUserIds.add(memberId);
          sendEventToUser(memberId, {
            type: 'party-update',
            data: {
              reason: 'profile-updated',
              updatedUserId: userId,
              partyId: party.id
            }
          });
        }
      });
    }

  } catch (_error) {
    // エラーが発生してもプロフィール更新は続行
    // エラーログはloggerを使用（必要に応じて）
  }
}

