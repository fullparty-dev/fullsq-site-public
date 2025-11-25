import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    userId = user.id;

    // 未読通知数の取得
    const unreadCount = await prisma.notification.count({
      where: {
        userId: user.id,
        isRead: false,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      }
    });

    // カテゴリ別の未読数も取得
    const categoryCounts = await prisma.notification.groupBy({
      by: ['category'],
      where: {
        userId: user.id,
        isRead: false,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      },
      _count: {
        category: true
      }
    });

    const categoryBreakdown = categoryCounts.reduce((acc, item) => {
      if (item.category) {
        acc[item.category] = item._count.category;
      }
      return acc;
    }, {} as Record<string, number>);

    // セキュリティログ
    logger.database('SELECT', 'notifications', { userId: user.id, recordCount: 1 });
    
    // ユーザーアクションログ
    logger.userAction('unread_count_fetched', user.id, 'notification', {
      unreadCount
    });

    return NextResponse.json({
      success: true,
      unreadCount,
      categoryBreakdown
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'fetch_unread_count'
    });
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
