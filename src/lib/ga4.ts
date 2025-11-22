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
    logger.info('Using explicit GA4 service account credentials', {
      hasEmail: Boolean(explicitEmail),
      hasKey: Boolean(explicitKey),
      emailLength: explicitEmail.length,
      keyLength: explicitKey.length
    });
    return {
      clientEmail: explicitEmail,
      privateKey: explicitKey
    };
  }

  const jsonCredentials = parseServiceAccountJson();
  if (jsonCredentials) {
    logger.info('Using JSON GA4 service account credentials', {
      hasEmail: Boolean(jsonCredentials.clientEmail),
      hasKey: Boolean(jsonCredentials.privateKey),
      emailLength: jsonCredentials.clientEmail.length,
      keyLength: jsonCredentials.privateKey.length
    });
  } else {
    logger.warn('No GA4 service account credentials found', {
      hasExplicitEmail: Boolean(explicitEmail),
      hasExplicitKey: Boolean(explicitKey),
      hasJsonEnv: Boolean(process.env.GA4_SERVICE_ACCOUNT_JSON),
      jsonLength: process.env.GA4_SERVICE_ACCOUNT_JSON?.length ?? 0
    });
  }

  return jsonCredentials;
};

export const fetchRealtimeActiveUsers = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.warn('GA4 credentials or property id not configured, skipping realtime fetch', {
      propertyConfigured: Boolean(propertyId),
      propertyIdLength: propertyId?.length ?? 0,
      credentialsConfigured: Boolean(credentials),
      hasEmail: Boolean(credentials?.clientEmail),
      hasKey: Boolean(credentials?.privateKey),
      envKeys: Object.keys(process.env).filter(k => k.includes('GA4'))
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

    logger.info('Calling GA4 realtime API', {
      propertyId,
      hasAuth: Boolean(auth),
      email: credentials.clientEmail.substring(0, 10) + '...' // ログに完全なメールアドレスを出さない
    });

    const response = await analyticsData.properties.runRealtimeReport({
      property: `properties/${propertyId}`,
      requestBody: {
        metrics: [{ name: 'activeUsers' }]
      }
    });

    // レスポンスの構造を確認
    if (!response.data || !response.data.rows || response.data.rows.length === 0) {
      // アクティブユーザーが0人の場合、rowsが空になる可能性がある
      // この場合、0を返す（nullではなく）
      logger.info('GA4 realtime report: no rows (likely 0 active users)', {
        hasData: Boolean(response.data),
        hasRows: Boolean(response.data?.rows),
        rowCount: response.data?.rows?.length ?? 0
      });
      return 0;
    }

    const firstRow = response.data.rows[0];
    if (!firstRow || !firstRow.metricValues || firstRow.metricValues.length === 0) {
      logger.warn('GA4 realtime report: row exists but no metric values', {
        hasRow: Boolean(firstRow),
        hasMetricValues: Boolean(firstRow?.metricValues),
        metricValuesCount: firstRow?.metricValues?.length ?? 0
      });
      return null;
    }

    const valueString = firstRow.metricValues[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    // デバッグ用ログ
    logger.info('GA4 active users fetched', {
      valueString,
      parsed,
      isFinite: Number.isFinite(parsed),
      rowCount: response.data.rows.length
    });

    // 0も有効な値として扱う（アクティブユーザーが0人の場合）
    if (parsed === null || !Number.isFinite(parsed)) {
      logger.warn('GA4 active users: invalid parsed value', { valueString, parsed });
      return null;
    }

    return parsed;
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    const errorContext: Record<string, unknown> = {
      propertyId,
      hasCredentials: Boolean(credentials),
      errorType: error?.constructor?.name
    };
    
    // Google APIエラーの詳細を取得
    if (error && typeof error === 'object' && 'response' in error) {
      const apiError = error as { response?: { status?: number; statusText?: string; data?: unknown } };
      errorContext.status = apiError.response?.status;
      errorContext.statusText = apiError.response?.statusText;
      errorContext.data = apiError.response?.data;
    }
    
    logger.error('Failed to fetch GA4 realtime users', errorObj, errorContext);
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
  const CACHE_TTL_SECONDS = 60; // 1分

  // 強制更新でない場合は、まずキャッシュを確認
  if (!forceRefresh) {
    const cached = await getCache<number>(CACHE_KEY);
    logger.info('Checking cache for active users', {
      cacheKey: CACHE_KEY,
      cached,
      cachedType: typeof cached,
      isNull: cached === null,
      isNumber: typeof cached === 'number'
    });
    // キャッシュされた値がnumber型でない場合、無視する（古い形式の可能性）
    if (cached !== null && typeof cached === 'number') {
      return cached;
    }
  }

  // キャッシュが無効または強制更新の場合、GA4 APIを呼び出す
  const activeUsers = await fetchRealtimeActiveUsers();
  
  logger.info('getCachedRealtimeActiveUsers result', {
    forceRefresh,
    activeUsers,
    activeUsersType: typeof activeUsers,
    isNull: activeUsers === null,
    isUndefined: activeUsers === undefined,
    isNumber: typeof activeUsers === 'number'
  });
  
  // 型チェックを厳密にする
  if (activeUsers !== null && activeUsers !== undefined && typeof activeUsers === 'number') {
    // 成功した場合はキャッシュに保存（非同期で実行、エラーは無視）
    await setCache(CACHE_KEY, activeUsers, CACHE_TTL_SECONDS).catch((error) => {
      logger.error('Failed to cache active users', error as Error);
    });
    logger.info('Cached active users', { activeUsers, ttl: CACHE_TTL_SECONDS });
  } else {
    // GA4 API呼び出しが失敗した場合、キャッシュから古い値を返す（フォールバック）
    const cached = await getCache<number>(CACHE_KEY);
    logger.info('GA4 API returned null/undefined, checking cache', {
      cached,
      cachedType: typeof cached,
      isNull: cached === null,
      isNumber: typeof cached === 'number'
    });
    // 型チェックを厳密にする
    if (cached !== null && cached !== undefined && typeof cached === 'number') {
      logger.info('GA4 API failed, using cached value as fallback', { cached });
      return cached;
    }
  }

  // nullまたはundefinedの場合はnullを返す
  return activeUsers === undefined ? null : activeUsers;
};

/**
 * 累積ページビュー数を取得
 * @returns 累積ページビュー数（取得失敗時はnull）
 */
export const fetchTotalPageViews = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping total page views fetch', {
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

    // 全期間のページビュー数を取得
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: '2020-01-01', // GA4の開始日
            endDate: 'today'
          }
        ],
        metrics: [
          { name: 'screenPageViews' }
        ]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 total page views', error as Error);
    return null;
  }
};

/**
 * 本日のページビュー数を取得
 * @returns 本日のページビュー数（取得失敗時はnull）
 */
export const fetchTodayPageViews = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping today page views fetch', {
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

    // 本日のページビュー数を取得
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: 'today',
            endDate: 'today'
          }
        ],
        metrics: [
          { name: 'screenPageViews' }
        ]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 today page views', error as Error);
    return null;
  }
};

/**
 * 累積セッション数を取得
 * @returns 累積セッション数（取得失敗時はnull）
 */
export const fetchTotalSessions = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping total sessions fetch', {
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

    // 全期間のセッション数を取得
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: '2020-01-01', // GA4の開始日
            endDate: 'today'
          }
        ],
        metrics: [
          { name: 'sessions' }
        ]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 total sessions', error as Error);
    return null;
  }
};

/**
 * 本日のセッション数を取得
 * @returns 本日のセッション数（取得失敗時はnull）
 */
export const fetchTodaySessions = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping today sessions fetch', {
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

    // 本日のセッション数を取得
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: 'today',
            endDate: 'today'
          }
        ],
        metrics: [
          { name: 'sessions' }
        ]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 today sessions', error as Error);
    return null;
  }
};

/**
 * 過去7日間の日別統計を取得
 * @returns 日別統計データ（取得失敗時は空配列）
 */
export interface DailyStats {
  date: string; // YYYY-MM-DD形式
  pageViews: number;
  sessions: number;
  activeUsers: number;
}

export const fetchDailyStats = async (days: number = 7): Promise<DailyStats[]> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping daily stats fetch', {
      propertyConfigured: Boolean(propertyId),
      credentialsConfigured: Boolean(credentials)
    });
    return [];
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

    // 過去N日間の日別統計を取得
    const endDate: string = new Date().toISOString().split('T')[0]!;
    const startDate: string = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;

    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate,
            endDate
          }
        ],
        dimensions: [
          { name: 'date' }
        ],
        metrics: [
          { name: 'screenPageViews' },
          { name: 'sessions' },
          { name: 'activeUsers' }
        ],
        orderBys: [
          {
            dimension: {
              dimensionName: 'date'
            }
          }
        ]
      }
    });

    const rows = response.data.rows || [];
    return rows.map(row => {
      const dateValue = row.dimensionValues?.[0]?.value || '';
      // YYYYMMDD形式をYYYY-MM-DDに変換
      const formattedDate = dateValue.length === 8 
        ? `${dateValue.substring(0, 4)}-${dateValue.substring(4, 6)}-${dateValue.substring(6, 8)}`
        : dateValue;

      return {
        date: formattedDate,
        pageViews: Number(row.metricValues?.[0]?.value || 0),
        sessions: Number(row.metricValues?.[1]?.value || 0),
        activeUsers: Number(row.metricValues?.[2]?.value || 0)
      };
    });
  } catch (error) {
    logger.error('Failed to fetch GA4 daily stats', error as Error);
    return [];
  }
};

/**
 * 平均セッション時間を取得（秒単位）
 * @returns 平均セッション時間（秒、取得失敗時はnull）
 */
export const fetchAverageSessionDuration = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping average session duration fetch', {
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

    // 平均セッション時間を取得（過去30日間）
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: '30daysAgo',
            endDate: 'today'
          }
        ],
        metrics: [
          { name: 'averageSessionDuration' }
        ]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 average session duration', error as Error);
    return null;
  }
};

/**
 * UI操作イベントのデータを取得
 * @param eventName イベント名（例: 'ui_filter_change', 'ui_game_select'）
 * @param startDate 開始日（YYYY-MM-DD形式、デフォルト: 7日前）
 * @param endDate 終了日（YYYY-MM-DD形式、デフォルト: 今日）
 * @returns イベントデータ
 */
export interface UIEventData {
  eventName: string;
  eventCount: number;
  uniqueUsers: number;
  date: string;
}

export const fetchUIEventData = async (
  eventName: string,
  startDate?: string,
  endDate?: string
): Promise<UIEventData[]> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping UI event fetch', {
      propertyConfigured: Boolean(propertyId),
      credentialsConfigured: Boolean(credentials)
    });
    return [];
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

    // デフォルトの日付範囲（過去7日間）
    const end = endDate || new Date().toISOString().split('T')[0];
    const start = startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: start as string,
            endDate: end as string
          }
        ],
        dimensions: [
          { name: 'eventName' },
          { name: 'date' }
        ],
        metrics: [
          { name: 'eventCount' },
          { name: 'activeUsers' }
        ],
        dimensionFilter: {
          filter: {
            fieldName: 'eventName',
            stringFilter: {
              matchType: 'EXACT',
              value: eventName
            }
          }
        },
        orderBys: [
          {
            dimension: {
              dimensionName: 'date'
            }
          }
        ]
      }
    });

    const rows = response.data.rows || [];
    return rows.map(row => ({
      eventName: row.dimensionValues?.[0]?.value || eventName,
      eventCount: Number(row.metricValues?.[0]?.value || 0),
      uniqueUsers: Number(row.metricValues?.[1]?.value || 0),
      date: row.dimensionValues?.[1]?.value || ''
    }));
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    const errorMessage = errorObj.message;
    
    logger.error(`Failed to fetch GA4 UI event data for ${eventName}`, errorObj, {
      eventName,
      propertyId,
      serviceAccountEmail: credentials.clientEmail
    });
    
    // 権限エラーの場合は詳細を記録
    if (errorMessage.includes('PERMISSION_DENIED') || errorMessage.includes('403')) {
      logger.error('GA4 Permission Denied - Service account may need "Viewer" role in GA4 property', errorObj, {
        serviceAccountEmail: credentials.clientEmail,
        propertyId
      });
    }
    
    return [];
  }
};

/**
 * 複数のUI操作イベントのデータを一括取得
 * @param eventNames イベント名の配列
 * @param startDate 開始日（YYYY-MM-DD形式、デフォルト: 7日前）
 * @param endDate 終了日（YYYY-MM-DD形式、デフォルト: 今日）
 * @returns イベント名をキーとしたイベントデータのマップ
 */
export const fetchMultipleUIEventData = async (
  eventNames: string[],
  startDate?: string,
  endDate?: string
): Promise<Record<string, UIEventData[]>> => {
  const results: Record<string, UIEventData[]> = {};

  // 並列で取得（ただし、APIレート制限に注意）
  const promises = eventNames.map(async (eventName) => {
    const data = await fetchUIEventData(eventName, startDate, endDate);
    return { eventName, data };
  });

  const allResults = await Promise.all(promises);
  
  allResults.forEach(({ eventName, data }) => {
    results[eventName] = data;
  });

  return results;
};

/**
 * UI操作イベントの集計データを取得（日付別の合計）
 * @param eventName イベント名
 * @param startDate 開始日（YYYY-MM-DD形式、デフォルト: 7日前）
 * @param endDate 終了日（YYYY-MM-DD形式、デフォルト: 今日）
 * @returns 集計データ
 */
export interface UIEventSummary {
  totalEvents: number;
  totalUniqueUsers: number;
  averageEventsPerDay: number;
  averageUsersPerDay: number;
  dailyData: UIEventData[];
}

export const fetchUIEventSummary = async (
  eventName: string,
  startDate?: string,
  endDate?: string
): Promise<UIEventSummary | null> => {
  const dailyData = await fetchUIEventData(eventName, startDate, endDate);

  // デバッグ用: データが取得できなかった場合のログ
  if (dailyData.length === 0) {
    logger.info(`No data found for UI event: ${eventName}`, {
      eventName,
      startDate: startDate || '7 days ago',
      endDate: endDate || 'today'
    });
    return null;
  }

  const totalEvents = dailyData.reduce((sum, data) => sum + data.eventCount, 0);
  const totalUniqueUsers = dailyData.reduce((sum, data) => sum + data.uniqueUsers, 0);
  const days = dailyData.length;
  const averageEventsPerDay = days > 0 ? totalEvents / days : 0;
  const averageUsersPerDay = days > 0 ? totalUniqueUsers / days : 0;

  logger.info(`UI event summary fetched: ${eventName}`, {
    eventName,
    totalEvents,
    totalUniqueUsers,
    days
  });

  return {
    totalEvents,
    totalUniqueUsers,
    averageEventsPerDay,
    averageUsersPerDay,
    dailyData
  };
};

