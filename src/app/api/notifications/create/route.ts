import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { sendEventToUser } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';
import { NotificationPriority } from '@/types/schema';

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
      logger.security('Invalid token for notification creation', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    const body = await request.json();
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
    } = body;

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
        linkUrl,
        priority,
        category,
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

  } catch (_error) {
    logger.error('Failed to create notification', _error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
