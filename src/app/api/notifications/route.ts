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

    // クエリパラメータの取得
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const isRead = searchParams.get('isRead');
    const category = searchParams.get('category');
    const type = searchParams.get('type');

    // ページネーション設定
    const skip = (page - 1) * limit;

    // フィルタ条件の構築
    const where: {
      userId: string;
      OR: Array<{ expiresAt: null } | { expiresAt: { gt: Date } }>;
      isRead?: boolean;
      category?: string;
      type?: string;
    } = {
      userId: user.id,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } }
      ]
    };

    if (isRead !== null) {
      where.isRead = isRead === 'true';
    }

    if (category) {
      where.category = category;
    }

    if (type) {
      where.type = type;
    }

    // 通知一覧の取得
    const [notifications, totalCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: [
          { createdAt: 'desc' },
          { priority: 'desc' }
        ],
        skip,
        take: limit
      }),
      prisma.notification.count({ where })
    ]);

    // セキュリティログ
    logger.database('SELECT', 'notifications', { userId: user.id, recordCount: notifications.length });
    
    // ユーザーアクションログ
    logger.userAction('notifications_listed', user.id, 'notification', {
      count: notifications.length,
      page,
      limit
    });

    return NextResponse.json({
      success: true,
      notifications: notifications.map(notification => ({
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
      })),
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'fetch_notifications'
    });
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
