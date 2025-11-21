import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';

import { logger } from '@/lib/logger';
import { checkMaintenanceStatus } from '@/lib/maintenance-check';
import { prisma } from '@/lib/prisma';

/**
 * APIルートの制限設定
 */
export interface RouteConfig {
  maintenance?: boolean;
  ban?: boolean;
  admin?: boolean;
  developer?: boolean; // 開発者フラグ必須
  public?: boolean; // 認証不要
}

/**
 * ルート設定のマッピング
 * ワイルドカードパターンに基づいて自動的に制限を適用
 */
const ROUTE_CONFIGS: Record<string, RouteConfig> = {
  // 管理者API - メンテナンス除外 + 管理者権限必須
  '/api/admin/**': { maintenance: true, admin: true },
  
  // 認証API - メンテナンス除外 + BANチェック
  '/api/auth/**': { maintenance: true, ban: true },
  
  // ユーザーAPI - メンテナンス + BANチェック
  '/api/user/**': { maintenance: true, ban: true },
  
  // パーティーAPI - メンテナンス + BANチェック
  '/api/party/**': { maintenance: true, ban: true },
  '/api/parties/**': { maintenance: true, ban: true },
  
  // 公開API - 制限なし
  '/api/maintenance/**': { public: true },
  '/api/master-data/**': { public: true },
  
  // アップロードAPI - メンテナンス + BANチェック
  '/api/upload/**': { maintenance: true, ban: true },
  
  // 通知API - メンテナンス + BANチェック
  '/api/notifications/**': { maintenance: true, ban: true },
  
  // 検索API - メンテナンス + BANチェック
  '/api/users/**': { maintenance: true, ban: true },
  '/api/search/**': { maintenance: true, ban: true },
  
  // デバッグAPI - 開発者フラグ必須
  '/api/debug/**': { maintenance: true, ban: true, developer: true },
  
  // レポートAPI - メンテナンス + BANチェック
  '/api/report/**': { maintenance: true, ban: true },
  
  // デフォルト - 安全側に倒す
  '/api/**': { maintenance: true, ban: true },
};

/**
 * ワイルドカードパターンマッチング
 */
export function matchPattern(pathname: string, pattern: string): boolean {
  // ** を .* に変換して正規表現に
  const regexPattern = pattern
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*');
  
  const regex = new RegExp(`^${regexPattern}$`);
  return regex.test(pathname);
}

/**
 * パスに基づいてルート設定を取得
 * ワイルドカードパターンでマッチング
 */
function getRouteConfig(pathname: string): RouteConfig {
  // 完全一致をチェック
  if (ROUTE_CONFIGS[pathname]) {
    return ROUTE_CONFIGS[pathname];
  }
  
  // ワイルドカードパターンでマッチング
  for (const [pattern, config] of Object.entries(ROUTE_CONFIGS)) {
    if (matchPattern(pathname, pattern)) {
      return config;
    }
  }
  
  // デフォルト設定（安全側に倒す）
  return { maintenance: true, ban: true };
}

/**
 * ルートインターセプター
 * すべてのAPIリクエストを自動的にインターセプト
 */
export async function interceptRoute(
  request: NextRequest,
  handler: (request: NextRequest, ...args: unknown[]) => Promise<NextResponse>
): Promise<NextResponse> {
  const pathname = new URL(request.url).pathname;
  const config = getRouteConfig(pathname);
  
  // 公開APIの場合は制限なし
  if (config.public) {
    return handler(request);
  }
  
  // 認証ヘッダーからユーザーIDを取得
  const authHeader = request.headers.get('authorization');
  let userId: string | undefined;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.substring(7);
      const { createServerSupabaseClient } = await import('@/lib/supabase');
      const supabase = createServerSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id;
      
      // Sentryにユーザーコンテキストを設定
      if (userId) {
        try {
          Sentry.setUser({
            id: userId,
          });
          
          // リクエスト情報も設定
          const url = new URL(request.url);
          Sentry.setContext('request', {
            method: request.method,
            url: request.url,
            pathname: url.pathname,
            search: url.search,
            headers: {
              'user-agent': request.headers.get('user-agent') || undefined,
              'x-forwarded-for': request.headers.get('x-forwarded-for') || undefined,
            },
          });
        } catch {
          // Sentryの設定に失敗しても処理は続行
        }
      }
    } catch {
      // 認証エラーは無視
    }
  }
  
  // メンテナンスチェック
  if (config.maintenance) {
    const maintenanceResponse = await checkMaintenanceStatus(userId);
    if (maintenanceResponse) {
      return maintenanceResponse;
    }
  }
  
  // BANチェック
  if (config.ban && userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          account: {
            select: {
              accountStatus: true,
            }
          }
        }
      });

      if (user?.account?.accountStatus === 'banned') {
        logger.security('Banned user access attempt', {
          userId,
          pathname,
          userAgent: request.headers.get('user-agent'),
          ip: request.headers.get('x-forwarded-for') || 'unknown'
        });

        return NextResponse.json(
          { 
            error: 'Account banned',
            message: 'アカウントが停止されています'
          },
          { status: 403 }
        );
      }
    } catch (error) {
      logger.error('BAN check failed', error as Error, {
        userId,
        request: {
          method: request.method,
          url: request.url,
          pathname,
        },
      });
      return NextResponse.json(
        { 
          error: 'Account verification failed',
          message: 'アカウント状態の確認に失敗しました'
        },
        { status: 500 }
      );
    }
  }
  
  // 管理者権限チェック
  if (config.admin && userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          account: {
            select: {
              role: true,
            }
          }
        }
      });

      if (!user || user.account?.role !== 'admin') {
        logger.security('Unauthorized admin access attempt', {
          userId,
          pathname,
          userAgent: request.headers.get('user-agent'),
          ip: request.headers.get('x-forwarded-for') || 'unknown'
        });

        return NextResponse.json(
          { error: 'Admin access required' },
          { status: 403 }
        );
      }
    } catch (error) {
      logger.error('Admin check failed', error as Error, {
        userId,
        request: {
          method: request.method,
          url: request.url,
          pathname,
        },
      });
      return NextResponse.json(
        { error: 'Authorization failed' },
        { status: 500 }
      );
    }
  }
  
  // 開発者フラグチェック
  if (config.developer && userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          account: {
            select: {
              specialFlags: true,
            }
          }
        }
      });

      const isDeveloper = user?.account?.specialFlags?.includes('developer');
      if (!isDeveloper) {
        logger.security('Unauthorized developer access attempt', {
          userId,
          pathname,
          userAgent: request.headers.get('user-agent'),
          ip: request.headers.get('x-forwarded-for') || 'unknown'
        });

        return NextResponse.json(
          { error: 'Developer access required' },
          { status: 403 }
        );
      }
    } catch (error) {
      logger.error('Developer check failed', error as Error, {
        userId,
        request: {
          method: request.method,
          url: request.url,
          pathname,
        },
      });
      return NextResponse.json(
        { error: 'Authorization failed' },
        { status: 500 }
      );
    }
  }
  
  // すべてのチェックをパスした場合は元のハンドラーを実行
  return handler(request);
}

/**
 * ルート設定を動的に追加/更新
 */
export function addRouteConfig(pattern: string, config: RouteConfig): void {
  ROUTE_CONFIGS[pattern] = config;
}

/**
 * 現在のルート設定を取得
 */
export function getRouteConfigs(): Record<string, RouteConfig> {
  return { ...ROUTE_CONFIGS };
}
