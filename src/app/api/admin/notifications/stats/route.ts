import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized admin notifications stats access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // クエリパラメータを取得（期間フィルタ用）
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // 期間フィルタの構築
    const dateFilter: { createdAt?: { gte?: Date; lte?: Date } } = {};
    if (startDate) {
      dateFilter.createdAt = { ...dateFilter.createdAt, gte: new Date(startDate) };
    }
    if (endDate) {
      dateFilter.createdAt = { ...dateFilter.createdAt, lte: new Date(endDate) };
    }

    // 全体統計
    const [
      totalNotifications,
      unreadNotifications,
      readNotifications,
      expiredNotifications,
      categoryStats,
      typeStats,
      priorityStats,
      userStats
    ] = await Promise.all([
      // 総通知数
      prisma.notification.count({
        where: dateFilter
      }),
      // 未読通知数
      prisma.notification.count({
        where: {
          ...dateFilter,
          isRead: false,
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } }
          ]
        }
      }),
      // 既読通知数
      prisma.notification.count({
        where: {
          ...dateFilter,
          isRead: true
        }
      }),
      // 期限切れ通知数
      prisma.notification.count({
        where: {
          ...dateFilter,
          expiresAt: { lt: new Date() }
        }
      }),
      // カテゴリ別統計
      prisma.notification.groupBy({
        by: ['category'],
        where: dateFilter,
        _count: true
      }),
      // タイプ別統計
      prisma.notification.groupBy({
        by: ['type'],
        where: dateFilter,
        _count: true
      }),
      // 優先度別統計
      prisma.notification.groupBy({
        by: ['priority'],
        where: dateFilter,
        _count: true
      }),
      // ユーザー別統計（通知数が多い順、上位20件）
      prisma.notification.groupBy({
        by: ['userId'],
        where: dateFilter,
        _count: true,
        orderBy: {
          _count: {
            userId: 'desc'
          }
        },
        take: 20
      })
    ]);

    // ユーザー情報を取得して統計に追加
    const userIds = userStats.map(stat => stat.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        displayID: true,
        name: true
      }
    });

    const userStatsWithInfo = userStats.map(stat => {
      const user = users.find(u => u.id === stat.userId);
      return {
        userId: stat.userId,
        displayID: user?.displayID || '不明',
        name: user?.name || '不明',
        notificationCount: stat._count
      };
    });

    // データアクセスログ
    logger.database('SELECT', 'notifications', { userId: user.id, operation: 'stats' });

    return NextResponse.json({
      stats: {
        total: totalNotifications,
        unread: unreadNotifications,
        read: readNotifications,
        expired: expiredNotifications,
        byCategory: categoryStats.map(stat => ({
          category: stat.category || '未分類',
          count: stat._count
        })),
        byType: typeStats.map(stat => ({
          type: stat.type,
          count: stat._count
        })),
        byPriority: priorityStats.map(stat => ({
          priority: stat.priority,
          count: stat._count
        })),
        byUser: userStatsWithInfo
      }
    });

  } catch (_error) {
    logger.error('Failed to fetch notification stats', _error as Error);
    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}


