/**
 * リアルタイム通信（SSE）のユーティリティ
 * 
 * 接続管理とイベント送信を担当
 */

type RealtimeEventType = 'notification' | 'party-update' | 'dm' | 'match';

interface RealtimeEvent {
  type: RealtimeEventType;
  data: unknown;
}

// グローバルスコープで接続管理を行う（モジュールの再読み込みに対応）
// Node.jsのグローバルオブジェクトを使用して、モジュール間で接続状態を共有
declare global {
  // eslint-disable-next-line no-var, vars-on-top
  var __realtime_connections: Map<string, ReadableStreamDefaultController<Uint8Array>[]> | undefined;
  // eslint-disable-next-line no-var, vars-on-top
  var __realtime_module_id: string | undefined;
}

// グローバル接続マップを初期化（既に存在する場合は再利用）
if (!global.__realtime_connections) {
  global.__realtime_connections = new Map<string, ReadableStreamDefaultController<Uint8Array>[]>();
  global.__realtime_module_id = Math.random().toString(36).substring(7);
  // eslint-disable-next-line no-console
  console.log(`[Realtime] Global connections map initialized with ID: ${global.__realtime_module_id}`);
} else {
  // eslint-disable-next-line no-console
  console.log(`[Realtime] Using existing global connections map (ID: ${global.__realtime_module_id})`);
}

const connections = global.__realtime_connections;
const MODULE_ID = global.__realtime_module_id!;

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
  
  // デバッグログ
  // eslint-disable-next-line no-console
  console.log(`[Realtime] Connection registered for user ${userId}:`, {
    moduleId: MODULE_ID,
    connectionCount: connections.get(userId)!.length,
    allUsers: Array.from(connections.keys()),
    totalConnections: getConnectionCount(),
  });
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
    // eslint-disable-next-line no-console
    console.warn(`[Realtime] Attempted to remove connection for user ${userId}, but no connections found`);
    return;
  }

  const index = userConnections.indexOf(controller);
  if (index > -1) {
    userConnections.splice(index, 1);
    // eslint-disable-next-line no-console
    console.log(`[Realtime] Connection removed for user ${userId}:`, {
      remainingConnections: userConnections.length,
      allUsers: Array.from(connections.keys()),
    });
  } else {
    // eslint-disable-next-line no-console
    console.warn(`[Realtime] Attempted to remove connection for user ${userId}, but controller not found in connections`);
  }

  if (userConnections.length === 0) {
    connections.delete(userId);
    // eslint-disable-next-line no-console
    console.log(`[Realtime] All connections removed for user ${userId}`);
  }
}

/**
 * 特定のユーザーにイベントを送信
 */
export function sendEventToUser(userId: string, event: RealtimeEvent): void {
  const userConnections = connections.get(userId);
  
  // デバッグ: 接続状態をログに出力
  // eslint-disable-next-line no-console
  console.log(`[Realtime] Attempting to send event to user ${userId}:`, {
    moduleId: MODULE_ID,
    eventType: event.type,
    hasConnections: !!userConnections,
    connectionCount: userConnections?.length || 0,
    allConnections: Array.from(connections.keys()),
    totalConnections: getConnectionCount(),
  });

  if (!userConnections || userConnections.length === 0) {
    // eslint-disable-next-line no-console
    console.warn(`[Realtime] No active connections for user ${userId}, event not sent:`, event.type);
    return;
  }

  const message = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;

  // eslint-disable-next-line no-console
  console.log(`[Realtime] Sending event to user ${userId}:`, event.type, event.data);

  // 全ての接続に送信
  userConnections.forEach((controller, index) => {
    try {
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(message));
      // eslint-disable-next-line no-console
      console.log(`[Realtime] Event sent successfully to user ${userId} (connection ${index + 1}/${userConnections.length})`);
    } catch (error) {
      // 接続が閉じられている場合は削除
      // eslint-disable-next-line no-console
      console.error(`[Realtime] Failed to send SSE event to user ${userId} (connection ${index + 1}):`, error);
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

    if (notifiedUserIds.size > 0) {
      // eslint-disable-next-line no-console
      console.log(`[Realtime] Notified ${notifiedUserIds.size} party members of profile update for user ${userId}`);
    }
  } catch (error) {
    // エラーが発生してもプロフィール更新は続行
    // eslint-disable-next-line no-console
    console.error(`[Realtime] Failed to notify party members of profile update for user ${userId}:`, error);
  }
}

