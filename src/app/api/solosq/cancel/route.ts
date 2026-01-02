import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得
    const user = await getUserFromRequest(request);
    
    if (!user) {
      logger.security('Unauthorized SoloSq matching cancel attempt', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // 現在のマッチング待機を取得
    const queueEntry = await prisma.soloSqMatchQueue.findFirst({
      where: {
        userId: user.id,
        status: 'waiting'
      }
    });

    if (!queueEntry) {
      return NextResponse.json(
        { error: 'マッチング待機が見つかりません' },
        { status: 404 }
      );
    }

    // ステータスをキャンセルに更新
    await prisma.soloSqMatchQueue.update({
      where: { id: queueEntry.id },
      data: {
        status: 'cancelled'
      }
    });

    logger.info('SoloSq matching cancelled', {
      userId: user.id,
      queueId: queueEntry.id
    });

    return NextResponse.json({
      success: true,
      message: 'マッチングをキャンセルしました'
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'SoloSq matching cancel'
    });
  }
}

export const POST = withAutoRestrictions(handlePOST);















