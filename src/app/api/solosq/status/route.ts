import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得
    const user = await getUserFromRequest(request);
    
    if (!user) {
      logger.security('Unauthorized SoloSq matching status request', {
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
      return NextResponse.json({
        success: true,
        isWaiting: false,
        queueEntry: null
      });
    }

    // 期限切れチェック
    if (queueEntry.expiresAt < new Date()) {
      // 期限切れの場合はステータスを更新
      await prisma.soloSqMatchQueue.update({
        where: { id: queueEntry.id },
        data: {
          status: 'expired'
        }
      });

      return NextResponse.json({
        success: true,
        isWaiting: false,
        queueEntry: null,
        message: 'マッチング待機が期限切れになりました'
      });
    }

    return NextResponse.json({
      success: true,
      isWaiting: true,
      queueEntry: {
        id: queueEntry.id,
        gameId: queueEntry.gameId,
        modeId: queueEntry.modeId,
        maxMembers: queueEntry.maxMembers,
        rankRange: queueEntry.rankRange,
        acceptedDevices: queueEntry.acceptedDevices,
        vcTool: queueEntry.vcTool,
        styleTags: queueEntry.styleTags,
        ageGroup: queueEntry.ageGroup,
        roles: queueEntry.roles,
        startTime: queueEntry.startTime.toISOString(),
        createdAt: queueEntry.createdAt.toISOString(),
        expiresAt: queueEntry.expiresAt.toISOString()
      }
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'SoloSq matching status'
    });
  }
}

export const GET = withAutoRestrictions(handleGET);



