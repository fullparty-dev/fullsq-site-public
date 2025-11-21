// Sentryコンテキスト設定用のユーティリティ
import * as Sentry from '@sentry/nextjs';

/**
 * ユーザーコンテキストをSentryスコープに設定
 * @param userId ユーザーID
 * @param additionalData 追加のユーザーデータ（email、usernameなど）
 */
export function setSentryUser(userId: string, additionalData?: {
  email?: string;
  username?: string;
  displayID?: string;
  [key: string]: unknown;
}): void {
  try {
    Sentry.setUser({
      id: userId,
      ...(additionalData?.email && { email: additionalData.email }),
      ...(additionalData?.username && { username: additionalData.username }),
      ...(additionalData?.displayID && { displayID: additionalData.displayID }),
    });
  } catch {
    // Sentryが利用できない場合は無視
  }
}

/**
 * リクエスト情報をSentryスコープに設定
 * @param request NextRequestオブジェクト
 */
export function setSentryRequestContext(request: Request): void {
  try {
    const url = new URL(request.url);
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
  } catch {
    // Sentryが利用できない場合は無視
  }
}

/**
 * ユーザーコンテキストをクリア
 */
export function clearSentryUser(): void {
  try {
    Sentry.setUser(null);
  } catch {
    // Sentryが利用できない場合は無視
  }
}


