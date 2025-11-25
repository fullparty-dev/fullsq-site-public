import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { sendEventToAllUsers } from '@/lib/realtime';

// メンテナンス情報取得
async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証・管理者権限チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // メンテナンス情報を取得
    const maintenanceInfo = await prisma.maintenanceInfo.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: maintenanceInfo
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'fetch_maintenance_info'
    });
  }
}

// メンテナンス情報更新
async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証・管理者権限チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      isAnnouncement?: boolean;
      isMaintenance?: boolean;
      status?: string;
      startAt?: string;
      endAt?: string;
      message?: string;
    }>(request, 'maintenance update');

    if (parseError) {
      return parseError;
    }

    const { 
      isAnnouncement, 
      isMaintenance, 
      status, 
      startAt, 
      endAt, 
      message 
    } = body;

    // 既存のメンテナンス情報を無効化
    await prisma.maintenanceInfo.updateMany({
      where: {
        OR: [
          { isAnnouncement: true },
          { isMaintenance: true }
        ]
      },
      data: {
        isAnnouncement: false,
        isMaintenance: false
      }
    });

    // 新しいメンテナンス情報を作成
    const maintenanceInfo = await prisma.maintenanceInfo.create({
      data: {
        isAnnouncement: isAnnouncement ?? false,
        isMaintenance: isMaintenance ?? false,
        status: status ?? null,
        startAt: startAt ? new Date(startAt) : null,
        endAt: endAt ? new Date(endAt) : null,
        message: message ?? null,
        createdBy: user.id
      }
    });

    // 管理者ログに記録
    logger.userAction('maintenance_updated', user.id, 'maintenance', {
      isAnnouncement,
      isMaintenance,
      status,
      startAt,
      endAt,
      message,
      ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    });

    // 全接続ユーザーにメンテナンス通知を送信
    try {
      sendEventToAllUsers({
        type: 'maintenance',
        data: {
          isMaintenance,
          isAnnouncement,
          status,
          startAt: maintenanceInfo.startAt?.toISOString() || null,
          endAt: maintenanceInfo.endAt?.toISOString() || null,
          message: maintenanceInfo.message
        }
      });
    } catch (error) {
      // SSE通知の送信に失敗してもメンテナンス設定は成功とする
      logger.error('Failed to send maintenance SSE notification', error as Error);
    }

    return NextResponse.json({
      success: true,
      data: maintenanceInfo
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'update_maintenance'
    });
  }
}

// 自動制限適用でエクスポート（管理者権限チェックはroute-interceptorで自動適用）
export const GET = withAutoRestrictions(handleGET);
export const POST = withAutoRestrictions(handlePOST);
