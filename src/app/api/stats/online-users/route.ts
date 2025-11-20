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
    const propertyId = process.env.GA4_PROPERTY_ID;
    const serviceAccountJson = process.env.GA4_SERVICE_ACCOUNT_JSON;
    const serviceAccountEmail = process.env.GA4_SERVICE_ACCOUNT_EMAIL;
    const serviceAccountKey = process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY;
    
    debugInfo.hasPropertyId = Boolean(propertyId);
    debugInfo.propertyIdLength = propertyId?.length ?? 0;
    debugInfo.propertyIdPreview = propertyId ? `${propertyId.substring(0, 5)}...` : null;
    debugInfo.hasServiceAccountJson = Boolean(serviceAccountJson);
    debugInfo.serviceAccountJsonLength = serviceAccountJson?.length ?? 0;
    debugInfo.hasServiceAccountEmail = Boolean(serviceAccountEmail);
    debugInfo.serviceAccountEmailPreview = serviceAccountEmail ? `${serviceAccountEmail.substring(0, 10)}...` : null;
    debugInfo.hasServiceAccountKey = Boolean(serviceAccountKey);
    debugInfo.serviceAccountKeyLength = serviceAccountKey?.length ?? 0;
    
    // すべてのGA4関連の環境変数キーを確認
    debugInfo.ga4EnvKeys = Object.keys(process.env).filter(k => k.includes('GA4'));
    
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
        propertyIdLength: debugInfo.propertyIdLength,
        propertyIdPreview: debugInfo.propertyIdPreview,
        hasCredentials: debugInfo.hasServiceAccountJson || (debugInfo.hasServiceAccountEmail && debugInfo.hasServiceAccountKey),
        hasServiceAccountJson: debugInfo.hasServiceAccountJson,
        serviceAccountJsonLength: debugInfo.serviceAccountJsonLength,
        hasServiceAccountEmail: debugInfo.hasServiceAccountEmail,
        hasServiceAccountKey: debugInfo.hasServiceAccountKey,
        serviceAccountKeyLength: debugInfo.serviceAccountKeyLength,
        ga4EnvKeys: debugInfo.ga4EnvKeys,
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

