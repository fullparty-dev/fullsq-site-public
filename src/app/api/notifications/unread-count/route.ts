import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { supabase } from '@/lib/supabase';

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
      logger.security('Invalid token for unread count', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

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

  } catch (_error) {
    logger.error('Failed to fetch unread count', _error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
