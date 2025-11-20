import { Buffer } from 'node:buffer';

import { google } from 'googleapis';

import { getCache, setCache } from '@/lib/app-cache';
import { logger } from '@/lib/logger';

type ServiceAccountCredentials = {
  clientEmail: string;
  privateKey: string;
};

const SCOPES = ['https://www.googleapis.com/auth/analytics.readonly'];

const parseServiceAccountJson = (): ServiceAccountCredentials | null => {
  const jsonString = process.env.GA4_SERVICE_ACCOUNT_JSON;

  if (!jsonString) {
    return null;
  }

  try {
    const parsed = JSON.parse(jsonString);
    return {
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key
    };
  } catch (_error) {
    try {
      const decoded = JSON.parse(Buffer.from(jsonString, 'base64').toString('utf-8'));
      return {
        clientEmail: decoded.client_email,
        privateKey: decoded.private_key
      };
    } catch (decodeError) {
      logger.error('Failed to parse GA4_SERVICE_ACCOUNT_JSON', decodeError as Error);
      return null;
    }
  }
};

const getServiceAccountCredentials = (): ServiceAccountCredentials | null => {
  const explicitEmail = process.env.GA4_SERVICE_ACCOUNT_EMAIL;
  const explicitKey = process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (explicitEmail && explicitKey) {
    return {
      clientEmail: explicitEmail,
      privateKey: explicitKey
    };
  }

  return parseServiceAccountJson();
};

export const fetchRealtimeActiveUsers = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping realtime fetch', {
      propertyConfigured: Boolean(propertyId),
      credentialsConfigured: Boolean(credentials)
    });
    return null;
  }

  try {
    const auth = new google.auth.JWT({
      email: credentials.clientEmail,
      key: credentials.privateKey.replace(/\\n/g, '\n'),
      scopes: SCOPES
    });

    const analyticsData = google.analyticsdata({
      version: 'v1beta',
      auth
    });

    const response = await analyticsData.properties.runRealtimeReport({
      property: `properties/${propertyId}`,
      requestBody: {
        metrics: [{ name: 'activeUsers' }]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 realtime users', error as Error);
    return null;
  }
};

/**
 * GA4のアクティブユーザー数をキャッシュから取得
 * キャッシュが期限切れまたは存在しない場合、GA4 APIを呼び出して更新
 * 
 * @param forceRefresh 強制更新する場合true（デフォルト: false）
 * @returns アクティブユーザー数（取得失敗時はnull）
 */
export const getCachedRealtimeActiveUsers = async (
  forceRefresh = false
): Promise<number | null> => {
  const CACHE_KEY = 'ga4:realtime_active_users';
  const CACHE_TTL_SECONDS = 1 * 60; // 1分

  // 強制更新でない場合は、まずキャッシュを確認
  if (!forceRefresh) {
    const cached = await getCache<number>(CACHE_KEY);
    if (cached !== null && typeof cached === 'number') {
      return cached;
    }
  }

  // キャッシュが無効または強制更新の場合、GA4 APIを呼び出す
  const activeUsers = await fetchRealtimeActiveUsers();
  
  if (activeUsers !== null) {
    // 成功した場合はキャッシュに保存（非同期で実行、エラーは無視）
    setCache(CACHE_KEY, activeUsers, CACHE_TTL_SECONDS).catch(() => {
      // キャッシュ保存のエラーは無視（API呼び出しは成功している）
    });
  } else {
    // GA4 API呼び出しが失敗した場合、キャッシュから古い値を返す（フォールバック）
    const cached = await getCache<number>(CACHE_KEY);
    if (cached !== null && typeof cached === 'number') {
      logger.info('GA4 API failed, using cached value as fallback');
      return cached;
    }
  }

  return activeUsers;
};

