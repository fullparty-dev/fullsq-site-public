import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';
import { NotificationPriority } from '@/types/schema';

export async function POST(request: NextRequest) {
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
      logger.security('Unauthorized admin notification send attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      targetUserId?: string;
      targetUserIds?: string[];
      type?: string;
      title?: string;
      body?: string;
      linkUrl?: string;
      priority?: NotificationPriority;
      category?: string;
      metadata?: unknown;
      expiresAt?: string;
      reason?: string;
    }>(request, 'admin send notification');

    if (parseError) {
      return parseError;
    }

    const { 
      targetUserId,      // 個別送信の場合
      targetUserIds,     // バッチ送信の場合
      type, 
      title, 
      body: notificationBody, 
      linkUrl, 
      priority = NotificationPriority.NORMAL,
      category,
      metadata,
      expiresAt,
      reason              // 送信理由（AdminLog用）
    } = body;

    // 必須フィールドの検証
    if (!type || !title || !notificationBody) {
      return NextResponse.json(
        { error: '必須フィールドが不足しています（type, title, body）' },
        { status: 400 }
      );
    }

    // 送信先の検証
    if (!targetUserId && !targetUserIds) {
      // 全員送信の場合
      // 全ユーザーを取得
      const allUsers = await prisma.user.findMany({
        where: {
          deletedAt: null,
          account: {
            accountStatus: {
              not: 'banned'
            }
          }
        },
        select: { id: true }
      });

      const userIds = allUsers.map(u => u.id);
      const notifications = await prisma.$transaction(
        userIds.map(userId =>
          prisma.notification.create({
            data: {
              userId,
              type,
              title,
              body: notificationBody,
              linkUrl: linkUrl ?? null,
              priority,
              category: category ?? null,
              metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
              expiresAt: expiresAt ? new Date(expiresAt) : null
            }
          })
        )
      );

      // AdminLogに記録
      await prisma.adminLog.create({
        data: {
          adminId: user.id,
          action: 'admin_notification_send_bulk',
          resource: 'notification',
          resourceId: null, // 全員送信
          details: {
            notification: {
              type,
              title,
              body: notificationBody,
              linkUrl,
              priority,
              category,
              expiresAt
            },
            targetType: 'all',
            targetCount: userIds.length
          },
          reason: reason || 'システム通知送信（全員）',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        }
      });

      // セキュリティログ
      logger.database('INSERT', 'notifications', { userId: user.id, recordCount: notifications.length });
      logger.userAction('admin_notification_send_bulk', user.id, 'notification', {
        targetType: 'all',
        targetCount: notifications.length,
        type,
        category
      });

      return NextResponse.json({
        success: true,
        message: `${notifications.length}件の通知を送信しました`,
        sentCount: notifications.length,
        targetType: 'all'
      });

    } else if (targetUserIds && Array.isArray(targetUserIds)) {
      // バッチ送信の場合
      if (targetUserIds.length === 0) {
        return NextResponse.json(
          { error: '送信先ユーザーIDが指定されていません' },
          { status: 400 }
        );
      }

      // ユーザーが存在するか確認
      const existingUsers = await prisma.user.findMany({
        where: {
          id: { in: targetUserIds },
          deletedAt: null
        },
        select: { id: true }
      });

      const existingUserIds = existingUsers.map(u => u.id);
      const invalidUserIds = targetUserIds.filter(id => !existingUserIds.includes(id));

      if (invalidUserIds.length > 0) {
        return NextResponse.json(
          { error: `存在しないユーザーID: ${invalidUserIds.join(', ')}` },
          { status: 400 }
        );
      }

      const notifications = await prisma.$transaction(
        existingUserIds.map(userId =>
          prisma.notification.create({
            data: {
              userId,
              type,
              title,
              body: notificationBody,
              linkUrl: linkUrl ?? null,
              priority,
              category: category ?? null,
              metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
              expiresAt: expiresAt ? new Date(expiresAt) : null
            }
          })
        )
      );

      // AdminLogに記録
      await prisma.adminLog.create({
        data: {
          adminId: user.id,
          action: 'admin_notification_send_bulk',
          resource: 'notification',
          resourceId: null, // バッチ送信
          details: {
            notification: {
              type,
              title,
              body: notificationBody,
              linkUrl,
              priority,
              category,
              expiresAt
            },
            targetType: 'batch',
            targetCount: notifications.length,
            targetUserIds: existingUserIds
          },
          reason: reason || 'システム通知送信（バッチ）',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        }
      });

      // セキュリティログ
      logger.database('INSERT', 'notifications', { userId: user.id, recordCount: notifications.length });
      logger.userAction('admin_notification_send_bulk', user.id, 'notification', {
        targetType: 'batch',
        targetCount: notifications.length,
        type,
        category
      });

      return NextResponse.json({
        success: true,
        message: `${notifications.length}件の通知を送信しました`,
        sentCount: notifications.length,
        targetType: 'batch',
        targetUserIds: existingUserIds
      });

    } else {
      // 個別送信の場合
      if (!targetUserId) {
        return NextResponse.json(
          { error: '送信先ユーザーIDが指定されていません' },
          { status: 400 }
        );
      }

      // ユーザーが存在するか確認
      const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, displayID: true, name: true }
      });

      if (!targetUser) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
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

      // AdminLogに記録
      await prisma.adminLog.create({
        data: {
          adminId: user.id,
          action: 'admin_notification_send',
          resource: 'notification',
          resourceId: targetUserId,
          details: {
            notification: {
              type,
              title,
              body: notificationBody,
              linkUrl,
              priority,
              category,
              expiresAt
            },
            targetType: 'individual',
            targetUser: {
              id: targetUser.id,
              displayID: targetUser.displayID,
              name: targetUser.name
            }
          },
          reason: reason || 'システム通知送信（個別）',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        }
      });

      // セキュリティログ
      logger.database('INSERT', 'notifications', { userId: user.id, recordCount: 1 });
      logger.userAction('admin_notification_send', user.id, 'notification', {
        targetUserId,
        type,
        category,
        priority
      });

      return NextResponse.json({
        success: true,
        message: '通知を送信しました',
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
        },
        targetType: 'individual',
        targetUser: {
          id: targetUser.id,
          displayID: targetUser.displayID,
          name: targetUser.name
        }
      });
    }

  } catch (_error) {
    logger.error('Failed to send notification', _error as Error);
    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}


