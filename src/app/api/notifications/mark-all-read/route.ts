import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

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

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'mark_all_notifications_read'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
