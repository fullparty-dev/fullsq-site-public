import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { SecurityRequestLogger } from '@/lib/security/requestLogger';

export async function GET(request: NextRequest) {
  try {
    // 認証チェック
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for notification list', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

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
    SecurityRequestLogger.logDataAccess('SELECT', 'notifications', user.id, notifications.length);
    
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
    logger.error('Failed to fetch notifications', error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
