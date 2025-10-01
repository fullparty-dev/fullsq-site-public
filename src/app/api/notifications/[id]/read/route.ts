import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { supabase } from '@/lib/supabase';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: notificationId } = await params;
    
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
      logger.security('Invalid token for notification read', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    // 通知の存在確認と所有者チェック
    const notification = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId: user.id
      }
    });

    if (!notification) {
      return NextResponse.json(
        { error: '通知が見つかりません' },
        { status: 404 }
      );
    }

    // 既に既読の場合は何もしない
    if (notification.isRead) {
      return NextResponse.json({
        success: true,
        message: '既に既読です',
        notification: {
          id: notification.id,
          isRead: notification.isRead
        }
      });
    }

    // 通知を既読にする
    const updatedNotification = await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true }
    });

    // セキュリティログ
    logger.database('UPDATE', 'notifications', { userId: user.id, recordCount: 1 });
    
    // ユーザーアクションログ
    logger.userAction('notification_read', user.id, 'notification', {
      notificationId,
      type: notification.type
    });

    return NextResponse.json({
      success: true,
      message: '通知を既読にしました',
      notification: {
        id: updatedNotification.id,
        isRead: updatedNotification.isRead
      }
    });

  } catch (_error) {
    logger.error('Failed to mark notification as read', _error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
