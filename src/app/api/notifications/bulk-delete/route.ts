import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

async function handleDELETE(request: NextRequest) {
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
    const { body, error: parseError } = await parseJsonBody<{
      type?: string;
      category?: string;
    }>(request, 'bulk delete notifications');

    if (parseError) {
      return parseError;
    }

    const { type, category } = body;

    // 削除条件を構築
    const whereCondition: {
      userId: string;
      isRead?: boolean;
      category?: string;
    } = {
      userId: user.id
    };

    // 削除タイプに応じて条件を追加
    if (type === 'read') {
      // 既読済みの通知を削除
      whereCondition.isRead = true;
    } else if (type === 'all') {
      // すべての通知を削除（条件なし）
    } else if (type === 'category' && category) {
      // 特定カテゴリの通知を削除
      whereCondition.category = category;
    } else if (type === 'read_category' && category) {
      // 特定カテゴリの既読済み通知を削除
      whereCondition.category = category;
      whereCondition.isRead = true;
    } else {
      return NextResponse.json(
        { error: '無効な削除タイプです' },
        { status: 400 }
      );
    }

    // 削除対象の通知数を取得
    const count = await prisma.notification.count({
      where: whereCondition
    });

    if (count === 0) {
      return NextResponse.json({
        success: true,
        message: '削除対象の通知がありません',
        deletedCount: 0
      });
    }

    // 通知を一括削除
    const result = await prisma.notification.deleteMany({
      where: whereCondition
    });

    // セキュリティログ
    logger.database('DELETE', 'notifications', { userId: user.id, recordCount: result.count });
    
    // ユーザーアクションログ
    logger.userAction('notifications_bulk_deleted', user.id, 'notification', {
      deleteType: type,
      category: category || null,
      deletedCount: result.count
    });

    return NextResponse.json({
      success: true,
      message: `${result.count}件の通知を削除しました`,
      deletedCount: result.count
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'bulk_delete_notifications'
    });
  }
}

// 自動制限適用でエクスポート
export const DELETE = withAutoRestrictions(handleDELETE);
