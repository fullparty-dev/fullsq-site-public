import { NextRequest, NextResponse } from 'next/server';

import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let userId: string | undefined;
  try {
    const { id: notificationId } = await params;
    
    // 認証済みユーザーを取得（route-interceptorで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    userId = user.id;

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

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'mark_notification_read',
      notificationId: await params.then(p => p.id)
    });
  }
}
