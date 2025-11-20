import { NextResponse } from 'next/server';

import { getCachedRealtimeActiveUsers } from '@/lib/ga4';
import { logger } from '@/lib/logger';

/**
 * 全ユーザー向けオンライン数取得API
 * 認証不要で、GA4のアクティブユーザー数（過去30分）を返す
 * キャッシュから取得し、期限切れの場合は自動更新
 */
export async function GET() {
  try {
    const activeUsers = await getCachedRealtimeActiveUsers(false);
    
    logger.info('Online users API response', {
      activeUsers,
      activeUsersType: typeof activeUsers,
      isNull: activeUsers === null,
      isZero: activeUsers === 0
    });
    
    return NextResponse.json({
      success: true,
      data: {
        onlineUsers: activeUsers ?? 0,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    logger.error('Failed to get online users count', errorObj, {
      errorType: error?.constructor?.name
    });
    
    // エラー時も0を返す（フロントエンドでエラーハンドリングしやすくする）
    return NextResponse.json({
      success: false,
      data: {
        onlineUsers: 0,
        timestamp: new Date().toISOString()
      },
      error: 'Failed to get online users count',
      errorMessage: errorObj.message
    });
  }
}

