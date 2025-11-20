import { NextResponse } from 'next/server';

import { getCachedRealtimeActiveUsers } from '@/lib/ga4';
import { logger } from '@/lib/logger';

/**
 * 全ユーザー向けオンライン数取得API
 * 認証不要で、GA4のアクティブユーザー数（過去30分）を返す
 * キャッシュから取得し、期限切れの場合は自動更新
 */
export async function GET() {
  const debugInfo: Record<string, unknown> = {};
  
  try {
    // 環境変数のチェック（デバッグ用）
    debugInfo.hasPropertyId = Boolean(process.env.GA4_PROPERTY_ID);
    debugInfo.propertyIdLength = process.env.GA4_PROPERTY_ID?.length ?? 0;
    debugInfo.hasServiceAccountJson = Boolean(process.env.GA4_SERVICE_ACCOUNT_JSON);
    debugInfo.hasServiceAccountEmail = Boolean(process.env.GA4_SERVICE_ACCOUNT_EMAIL);
    debugInfo.hasServiceAccountKey = Boolean(process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY);
    
    const activeUsers = await getCachedRealtimeActiveUsers(false);
    
    debugInfo.activeUsers = activeUsers;
    debugInfo.activeUsersType = typeof activeUsers;
    debugInfo.isNull = activeUsers === null;
    debugInfo.isZero = activeUsers === 0;
    debugInfo.activeUsersStringified = JSON.stringify(activeUsers);
    debugInfo.isUndefined = activeUsers === undefined;
    debugInfo.timestamp = new Date().toISOString();
    
    logger.info('Online users API response', debugInfo);
    
    // 本番環境でもデバッグ情報を返す（問題特定のため）
    return NextResponse.json({
      success: true,
      data: {
        onlineUsers: activeUsers ?? 0,
        timestamp: new Date().toISOString()
      },
      // デバッグ情報（本番環境でも確認可能）
      debug: process.env.NODE_ENV === 'production' ? {
        hasPropertyId: debugInfo.hasPropertyId,
        hasCredentials: debugInfo.hasServiceAccountJson || (debugInfo.hasServiceAccountEmail && debugInfo.hasServiceAccountKey),
        activeUsersType: debugInfo.activeUsersType,
        isNull: debugInfo.isNull,
        isZero: debugInfo.isZero,
        activeUsersStringified: debugInfo.activeUsersStringified,
        isUndefined: debugInfo.isUndefined
      } : debugInfo
    });
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    debugInfo.error = errorObj.message;
    debugInfo.errorType = error?.constructor?.name;
    
    logger.error('Failed to get online users count', errorObj, debugInfo);
    
    // エラー時も0を返す（フロントエンドでエラーハンドリングしやすくする）
    return NextResponse.json({
      success: false,
      data: {
        onlineUsers: 0,
        timestamp: new Date().toISOString()
      },
      error: 'Failed to get online users count',
      errorMessage: errorObj.message,
      // デバッグ情報
      debug: process.env.NODE_ENV === 'production' ? {
        hasError: true,
        errorType: debugInfo.errorType
      } : debugInfo
    });
  }
}

