import { NextRequest, NextResponse } from 'next/server';

import { interceptRoute } from './route-interceptor';

/**
 * 統合されたAPI Wrapper
 * すべての制限ロジックをroute-interceptorに委譲
 */

/**
 * 自動制限適用（推奨）
 * ルートパスに基づいて自動的に制限を適用
 */
export function withAutoRestrictions<T extends (request: NextRequest) => Promise<NextResponse>>(
  handler: T
): T {
  return (async (request: NextRequest) => {
    return interceptRoute(request, handler);
  }) as T;
}

/**
 * 手動制限適用（後方互換性）
 * 明示的に制限を指定
 */
export function withRestrictions<T extends (...args: unknown[]) => Promise<NextResponse>>(
  restrictions: {
    maintenance?: boolean;
    ban?: boolean;
    admin?: boolean;
    developer?: boolean;
    public?: boolean;
  },
  handler: T
): T {
  return (async (request: NextRequest) => {
    // カスタム制限設定を一時的に適用
    // const pathname = new URL(request.url).pathname;
    // const customConfig = { ...restrictions };
    
    // カスタム制限でインターセプト
    return interceptRouteWithConfig(request, handler, restrictions);
  }) as T;
}

/**
 * メンテナンスチェックのみ（後方互換性）
 */
export function withMaintenanceCheck<T extends (...args: unknown[]) => Promise<NextResponse>>(
  handler: T
): T {
  return withRestrictions({ maintenance: true }, handler);
}

/**
 * 管理者権限チェックのみ（後方互換性）
 */
export function withAdminCheck<T extends (...args: unknown[]) => Promise<NextResponse>>(
  handler: T
): T {
  return withRestrictions({ maintenance: true, admin: true }, handler);
}

/**
 * カスタム制限設定でインターセプト
 */
async function interceptRouteWithConfig(
  request: NextRequest,
  handler: (request: NextRequest, ...args: unknown[]) => Promise<NextResponse>,
  config: Record<string, unknown>
): Promise<NextResponse> {
  // route-interceptorのロジックを再利用
  // 簡略化された実装
  // const pathname = new URL(request.url).pathname;
  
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
    } catch {
      // 認証エラーは無視
    }
  }
  
  // メンテナンスチェック
  if (config.maintenance) {
    const { checkMaintenanceStatus } = await import('@/lib/maintenance-check');
    const maintenanceResponse = await checkMaintenanceStatus(userId);
    if (maintenanceResponse) {
      return maintenanceResponse;
    }
  }
  
  // BANチェック
  if (config.ban && userId) {
    const { prisma } = await import('@/lib/prisma');
    const { logger } = await import('@/lib/logger');
    
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { account: true }
      });

      if (user?.account?.accountStatus === 'banned') {
        logger.security('Banned user access attempt', {
          userId,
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
      logger.error('BAN check failed', error instanceof Error ? error : new Error(String(error)));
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
    const { prisma } = await import('@/lib/prisma');
    const { logger } = await import('@/lib/logger');
    
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { account: true }
      });

      if (!user || user.account?.role !== 'admin') {
        logger.security('Unauthorized admin access attempt', {
          userId,
          userAgent: request.headers.get('user-agent'),
          ip: request.headers.get('x-forwarded-for') || 'unknown'
        });

        return NextResponse.json(
          { error: 'Admin access required' },
          { status: 403 }
        );
      }
    } catch (error) {
      logger.error('Admin check failed', error instanceof Error ? error : new Error(String(error)));
      return NextResponse.json(
        { error: 'Authorization failed' },
        { status: 500 }
      );
    }
  }
  
  // 開発者フラグチェック
  if (config.developer && userId) {
    const { prisma } = await import('@/lib/prisma');
    const { logger } = await import('@/lib/logger');
    
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { account: true }
      });

      const isDeveloper = user?.account?.specialFlags?.includes('developer');
      if (!isDeveloper) {
        logger.security('Unauthorized developer access attempt', {
          userId,
          userAgent: request.headers.get('user-agent'),
          ip: request.headers.get('x-forwarded-for') || 'unknown'
        });

        return NextResponse.json(
          { error: 'Developer access required' },
          { status: 403 }
        );
      }
    } catch (error) {
      logger.error('Developer check failed', error instanceof Error ? error : new Error(String(error)));
      return NextResponse.json(
        { error: 'Authorization failed' },
        { status: 500 }
      );
    }
  }
  
  // すべてのチェックをパスした場合は元のハンドラーを実行
  return handler(request);
}
