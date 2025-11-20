import { prisma } from './prisma';
import { logger } from './logger';

/**
 * app_cacheテーブルからキャッシュを取得
 * 有効期限をチェックし、期限切れの場合はnullを返す
 */
export async function getCache<T = string>(key: string): Promise<T | null> {
  try {
    const now = new Date();
    
    const cache = await prisma.appCache.findUnique({
      where: { key }
    });

    if (!cache) {
      return null;
    }

    // 有効期限をチェック
    if (cache.expiresAt < now) {
      // 期限切れのキャッシュは削除（オプション）
      await prisma.appCache.delete({
        where: { key }
      }).catch(() => {
        // 削除エラーは無視
      });
      return null;
    }

    // JSONとしてパースを試みる（失敗した場合はそのまま返す）
    try {
      return JSON.parse(cache.value) as T;
    } catch {
      return cache.value as T;
    }
  } catch (error) {
    logger.error(`Failed to get cache for key: ${key}`, error as Error);
    return null;
  }
}

/**
 * app_cacheテーブルにキャッシュを保存
 */
export async function setCache<T = string>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<void> {
  try {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

    const stringValue = typeof value === 'string' 
      ? value 
      : JSON.stringify(value);

    await prisma.appCache.upsert({
      where: { key },
      update: {
        value: stringValue,
        expiresAt,
        updatedAt: now
      },
      create: {
        key,
        value: stringValue,
        expiresAt
      }
    });
  } catch (error) {
    logger.error(`Failed to set cache for key: ${key}`, error as Error);
  }
}

/**
 * キャッシュを削除
 */
export async function deleteCache(key: string): Promise<void> {
  try {
    await prisma.appCache.delete({
      where: { key }
    }).catch(() => {
      // 既に削除されている場合は無視
    });
  } catch (error) {
    logger.error(`Failed to delete cache for key: ${key}`, error as Error);
  }
}

/**
 * 期限切れのキャッシュを一括削除（メンテナンス用）
 */
export async function cleanupExpiredCache(): Promise<number> {
  try {
    const now = new Date();
    
    const result = await prisma.appCache.deleteMany({
      where: {
        expiresAt: {
          lt: now
        }
      }
    });

    return result.count;
  } catch (error) {
    logger.error('Failed to cleanup expired cache', error as Error);
    return 0;
  }
}

