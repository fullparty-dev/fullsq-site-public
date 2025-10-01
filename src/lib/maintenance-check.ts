import { NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

/**
 * メンテナンス状態をチェックし、必要に応じてエラーレスポンスを返す
 * @param userId ユーザーID（管理者・開発者は除外）
 * @returns メンテナンス中でない場合はnull、メンテナンス中の場合はNextResponse
 */
export async function checkMaintenanceStatus(userId?: string): Promise<NextResponse | null> {
  try {
    // メンテナンス情報を取得
    const maintenanceInfo = await prisma.maintenanceInfo.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    // メンテナンス中でない場合は何もしない
    if (!maintenanceInfo?.isMaintenance) {
      return null;
    }

    // ユーザーIDが提供されていない場合はメンテナンス中として扱う
    if (!userId) {
      logger.security('Maintenance mode: Unauthenticated request blocked', {
        maintenanceActive: true,
        timestamp: new Date().toISOString()
      });
      
      return NextResponse.json(
        { 
          error: 'Service temporarily unavailable',
          message: 'サービスは現在メンテナンス中です',
          maintenance: true,
          status: maintenanceInfo.status,
          startAt: maintenanceInfo.startAt,
          endAt: maintenanceInfo.endAt,
          maintenanceMessage: maintenanceInfo.message
        },
        { status: 503 }
      );
    }

    // 管理者・開発者フラグを持つユーザーは除外
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { account: true }
    });

    if (!user) {
      logger.security('Maintenance mode: Unknown user blocked', {
        userId,
        maintenanceActive: true,
        timestamp: new Date().toISOString()
      });
      
      return NextResponse.json(
        { 
          error: 'Service temporarily unavailable',
          message: 'サービスは現在メンテナンス中です',
          maintenance: true,
          status: maintenanceInfo.status,
          startAt: maintenanceInfo.startAt,
          endAt: maintenanceInfo.endAt,
          maintenanceMessage: maintenanceInfo.message
        },
        { status: 503 }
      );
    }

    const isAdmin = user.account?.role === 'admin';
    const isDeveloper = user.account?.specialFlags?.includes('developer');

    // 管理者・開発者は除外
    if (isAdmin || isDeveloper) {
      return null;
    }

    // 一般ユーザーはメンテナンス中としてブロック
    logger.security('Maintenance mode: Regular user blocked', {
      userId,
      role: user.account?.role,
      specialFlags: user.account?.specialFlags,
      maintenanceActive: true,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json(
      { 
        error: 'Service temporarily unavailable',
        message: 'サービスは現在メンテナンス中です',
        maintenance: true,
        status: maintenanceInfo.status,
        startAt: maintenanceInfo.startAt,
        endAt: maintenanceInfo.endAt,
        maintenanceMessage: maintenanceInfo.message
      },
      { status: 503 }
    );

  } catch (error) {
    logger.error('Maintenance check failed', error as Error);
    
    // メンテナンスチェックに失敗した場合は安全側に倒してブロック
    return NextResponse.json(
      { 
        error: 'Service temporarily unavailable',
        message: 'サービス状態の確認中です。しばらくお待ちください。',
        maintenance: true
      },
      { status: 503 }
    );
  }
}
