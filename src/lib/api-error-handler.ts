// APIルートでのエラーハンドリング用ヘルパー
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { logger } from './logger';

/**
 * APIルートでエラーをキャッチしてSentryに送信し、適切なレスポンスを返す
 * @param error エラーオブジェクト
 * @param request リクエストオブジェクト
 * @param userId ユーザーID（オプション）
 * @param context 追加のコンテキスト情報
 */
export async function handleApiError(
  error: unknown,
  request: NextRequest,
  userId?: string,
  context?: Record<string, unknown>
): Promise<NextResponse> {
  const errorObj = error instanceof Error ? error : new Error(String(error));
  const url = new URL(request.url);

  // Sentryにエラーを送信
  try {
    // ユーザーコンテキストを設定
    if (userId) {
      Sentry.setUser({
        id: userId,
      });
    }

    // リクエスト情報を設定
    Sentry.setContext('request', {
      method: request.method,
      url: request.url,
      pathname: url.pathname,
      search: url.search,
      headers: {
        'user-agent': request.headers.get('user-agent') || undefined,
        'x-forwarded-for': request.headers.get('x-forwarded-for') || undefined,
        'referer': request.headers.get('referer') || undefined,
      },
    });

    // 追加のコンテキストを設定
    if (context) {
      Sentry.setContext('additional', context);
    }

    Sentry.captureException(errorObj, {
      tags: {
        source: 'api-route',
        method: request.method,
        pathname: url.pathname,
      },
      extra: {
        userId,
        ...context,
      },
    });
  } catch {
    // Sentryの送信に失敗しても処理は続行
  }

  // 詳細なエラー情報をコンソールに出力（開発環境）
  if (process.env.NODE_ENV === 'development') {
    console.error('API route error - Full error:', {
      name: errorObj.name,
      message: errorObj.message,
      stack: errorObj.stack,
      userId,
      request: {
        method: request.method,
        url: request.url,
        pathname: url.pathname,
      },
      context,
      hasDatabaseUrl: !!process.env.DATABASE_URL
    });
  }

  // ログに記録
  logger.error('API route error', errorObj, {
    ...(userId ? { userId } : {}),
    request: {
      method: request.method,
      url: request.url,
      pathname: url.pathname,
    },
    ...context,
  });

  // Prisma P1001エラー（データベース接続エラー）の特別処理
  if (error && typeof error === 'object' && 'code' in error && error.code === 'P1001') {
    return NextResponse.json(
      {
        error: 'データベースに接続できません。WiFi環境やネットワーク設定を確認してください。',
        type: 'network_connection_error',
        hint: 'VPN、ファイアウォール、または制限されたWiFi環境が原因の可能性があります。モバイル回線でお試しください。',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  // その他のエラー（本番では内部情報を返さない）
  const isDevelopment = process.env.NODE_ENV === 'development';
  const errorResponse: {
    error: string;
    timestamp: string;
    details?: string;
    environment?: string;
    stack?: string;
  } = {
    error: 'Internal server error',
    timestamp: new Date().toISOString(),
  };

  if (isDevelopment) {
    errorResponse.details = errorObj.message;
    errorResponse.environment = process.env.NODE_ENV || 'unknown';
    if (errorObj.stack) {
      errorResponse.stack = errorObj.stack;
    }
  }

  return NextResponse.json(errorResponse, { status: 500 });
}

/**
 * 認証ヘッダーからユーザーIDを取得
 * @param request リクエストオブジェクト
 * @returns ユーザーID（取得できない場合はundefined）
 */
export async function getUserIdFromRequest(request: NextRequest): Promise<string | undefined> {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return undefined;
  }

  try {
    const token = authHeader.substring(7);
    const { createServerSupabaseClient } = await import('@/lib/supabase');
    const supabase = createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser(token);
    return user?.id;
  } catch {
    // 認証エラーは無視
    return undefined;
  }
}

/**
 * 認証ヘッダーからSupabaseユーザーオブジェクトを取得
 * @param request リクエストオブジェクト
 * @returns Supabaseユーザーオブジェクト（取得できない場合はundefined）
 */
export async function getUserFromRequest(request: NextRequest): Promise<{ id: string } | undefined> {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return undefined;
  }

  try {
    const token = authHeader.substring(7);
    const { createServerSupabaseClient } = await import('@/lib/supabase');
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return undefined;
    }
    return { id: user.id };
  } catch {
    // 認証エラーは無視
    return undefined;
  }
}

