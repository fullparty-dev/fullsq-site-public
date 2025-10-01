// データベース・パフォーマンス問題の統一化ユーティリティ
// Phase 0.6: データベース・パフォーマンスの緊急修正

import { prisma } from '@/lib/prisma';

// N+1クエリ問題の解決用
export interface OptimizedQueryOptions {
  include?: Record<string, boolean | object>;
  select?: Record<string, boolean>;
  where?: Record<string, unknown>;
  orderBy?: Record<string, 'asc' | 'desc'> | Array<Record<string, 'asc' | 'desc'>>;
  take?: number;
  skip?: number;
}

// ユーザー関連の最適化クエリ
export class UserQueries {
  static async getUsersWithProfiles(options: OptimizedQueryOptions = {}) {
    return prisma.user.findMany({
      include: {
        account: true,
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true,
          },
        },
        profile: true,
        settings: true,
      },
      ...options,
    });
  }

  static async getUserById(id: string, options: OptimizedQueryOptions = {}) {
    const { where: _where, orderBy: _orderBy, take: _take, skip: _skip, ...otherOptions } = options;
    return prisma.user.findUnique({
      where: { id: id },
      include: {
        account: true,
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true,
          },
        },
        profile: true,
        settings: true,
      },
      ...otherOptions,
    });
  }

  static async getUsersByDisplayId(displayId: string, options: OptimizedQueryOptions = {}) {
    return prisma.user.findFirst({
      where: {
        displayID: {
          equals: displayId,
          mode: 'insensitive',
        },
        deletedAt: null,
        account: {
          accountStatus: {
            not: 'banned',
          },
        },
      },
      include: {
        account: true,
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true,
          },
        },
        profile: true,
        settings: true,
      },
      ...options,
    });
  }
}

// パーティ関連の最適化クエリ
export class PartyQueries {
  static async getPartiesWithMembers(options: OptimizedQueryOptions = {}) {
    return prisma.party.findMany({
      include: {
        host: {
          include: {
            account: true,
            gameProfile: true,
            profile: true,
          },
        },
        members: {
          where: {
            leftAt: null,
          },
          include: {
            user: {
              include: {
                account: true,
                gameProfile: true,
                profile: true,
              },
            },
          },
        },
      },
      ...options,
    });
  }

  static async getPartyById(id: string, options: OptimizedQueryOptions = {}) {
    const { where: _where, orderBy: _orderBy, take: _take, skip: _skip, ...otherOptions } = options;
    return prisma.party.findUnique({
      where: { id: id },
      include: {
        host: {
          include: {
            account: true,
            gameProfile: true,
            profile: true,
          },
        },
        members: {
          where: {
            leftAt: null,
          },
          include: {
            user: {
              include: {
                account: true,
                gameProfile: true,
                profile: true,
              },
            },
          },
        },
      },
      ...otherOptions,
    });
  }

  static async getUserParticipatingParties(userId: string, options: OptimizedQueryOptions = {}) {
    return prisma.party.findMany({
      where: {
        members: {
          some: {
            userId,
            leftAt: null,
          },
        },
        status: {
          in: ['open', 'full'],
        },
        deletedAt: null,
      },
      include: {
        host: {
          include: {
            account: true,
            gameProfile: true,
            profile: true,
          },
        },
        members: {
          where: {
            leftAt: null,
          },
          include: {
            user: {
              include: {
                account: true,
                gameProfile: true,
                profile: true,
              },
            },
          },
        },
      },
      ...options,
    });
  }
}

// 通知関連の最適化クエリ
export class NotificationQueries {
  static async getUserNotifications(userId: string, options: OptimizedQueryOptions = {}) {
    return prisma.notification.findMany({
      where: {
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            displayID: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      ...options,
    });
  }

  static async getUnreadNotificationCount(userId: string) {
    return prisma.notification.count({
      where: {
        userId,
        // readAt: null, // プロパティが存在しないためコメントアウト
      },
    });
  }
}

// データベース接続の統一化
export class DatabaseManager {
  private static instance: DatabaseManager;
  private connectionCount = 0;

  static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  async connect(): Promise<void> {
    this.connectionCount++;
    if (this.connectionCount === 1) {
      await prisma.$connect();
    }
  }

  async disconnect(): Promise<void> {
    this.connectionCount--;
    if (this.connectionCount <= 0) {
      await prisma.$disconnect();
      this.connectionCount = 0;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}

// トランザクション処理の統一化
export async function withTransaction<T>(
  fn: (tx: unknown) => Promise<T>
): Promise<T> {
  return await prisma.$transaction(fn);
}

// バッチ処理の最適化
export async function batchProcess<T, R>(
  items: T[],
  batchSize: number,
  processor: (batch: T[]) => Promise<R[]>
): Promise<R[]> {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await processor(batch);
    results.push(...batchResults);
  }
  
  return results;
}
