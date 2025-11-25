import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { sendEventToUser } from '@/lib/realtime';
import { NotificationPriority } from '@/types/schema';

async function handlePOST(request: NextRequest) {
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

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody(request, 'notification creation');
    if (parseError) {
      return parseError;
    }

    const { 
      targetUserId, 
      type, 
      title, 
      body: notificationBody, 
      linkUrl, 
      priority = NotificationPriority.NORMAL,
      category,
      metadata,
      expiresAt 
    } = body as {
      targetUserId?: string;
      type?: string;
      title?: string;
      body?: string;
      linkUrl?: string;
      priority?: NotificationPriority;
      category?: string;
      metadata?: unknown;
      expiresAt?: string;
    };

    // 必須フィールドの検証
    if (!targetUserId || !type || !title || !notificationBody) {
      return NextResponse.json(
        { error: '必須フィールドが不足しています' },
        { status: 400 }
      );
    }

    // 通知の作成
    const notification = await prisma.notification.create({
      data: {
        userId: targetUserId,
        type,
        title,
        body: notificationBody,
        linkUrl: linkUrl ?? null,
        priority,
        category: category ?? null,
        metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      }
    });

    // セキュリティログ
    logger.database('INSERT', 'notifications', { userId: user.id, recordCount: 1 });
    
    // ユーザーアクションログ
    logger.userAction('notification_created', user.id, 'notification', {
      targetUserId,
      type,
      category,
      priority
    });

    // リアルタイムイベントを送信
    sendEventToUser(targetUserId, {
      type: 'notification',
      data: {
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
      }
    });

    return NextResponse.json({
      success: true,
      notification: {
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
      }
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'create_notification'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
