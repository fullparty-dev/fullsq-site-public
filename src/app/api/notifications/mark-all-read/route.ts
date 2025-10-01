import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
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
      logger.security('Invalid token for mark all notifications as read', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    // ユーザーの未読通知を全て既読にする
    const result = await prisma.notification.updateMany({
      where: {
        userId: user.id,
        isRead: false
      },
      data: {
        isRead: true
      }
    });

    // セキュリティログ
    logger.database('UPDATE', 'notifications', { userId: user.id, recordCount: result.count });
    
    // ユーザーアクションログ
    logger.userAction('notifications_marked_all_read', user.id, 'notification', {
      updatedCount: result.count
    });

    return NextResponse.json({
      success: true,
      message: `${result.count}件の通知を既読にしました`,
      updatedCount: result.count
    });

  } catch (_error) {
    logger.error('Failed to mark all notifications as read', _error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
