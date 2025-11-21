// ログ出力用のユーティリティ
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogContext {
  userId?: string;
  action?: string;
  resource?: string;
  request?: {
    method?: string;
    url?: string;
    pathname?: string;
  };
  [key: string]: unknown;
}

/* eslint-disable no-console */
class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` | ${JSON.stringify(context)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${contextStr}`;
  }

  // Sentryにエラーを送信（サーバー側・クライアント側両対応）
  private sendToSentry(error: Error, message: string, context?: LogContext): void {
    try {
      // 動的インポートでSentryを読み込む（サーバー側・クライアント側両対応）
      // 非同期で送信（エラー送信の失敗でログ処理をブロックしない）
      const sentryPromise = import('@sentry/nextjs').then(async (Sentry) => {
        // ユーザーコンテキストを設定（userIdがある場合）
        if (context?.userId) {
          Sentry.setUser({
            id: context.userId,
          });
        }

        // リクエスト情報を追加（contextにrequestがある場合）
        if (context?.request) {
          Sentry.setContext('request', {
            method: context.request.method,
            url: context.request.url,
            pathname: context.request.pathname,
          });
        }

        Sentry.captureException(error, {
          tags: {
            logger: 'true',
            source: typeof window !== 'undefined' ? 'client' : 'server',
          },
          extra: {
            message,
            context: context || {},
          },
        });
      }).catch(() => {
        // Sentryが利用できない場合は無視（開発環境など）
      });
      
      // 非同期処理をバックグラウンドで実行（awaitしない）
      // エラー送信の完了を待たずに処理を続行
      void sentryPromise;
    } catch {
      // Sentryの送信に失敗してもログ出力は続行
    }
  }

  info(message: string, context?: LogContext): void {
    console.log(this.formatMessage('info', message, context));
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.formatMessage('warn', message, context));
  }

  error(message: string, error?: Error, context?: LogContext): void {
    const errorInfo = error ? ` | Error: ${error.message} | Stack: ${error.stack}` : '';
    console.error(this.formatMessage('error', message + errorInfo, context));
    
    // エラーがある場合はSentryにも送信
    if (error) {
      this.sendToSentry(error, message, context);
    }
  }

  debug(message: string, context?: LogContext): void {
    if (this.isDevelopment) {
      console.debug(this.formatMessage('debug', message, context));
    }
  }

  // セキュリティ関連のログ
  security(event: string, context?: LogContext): void {
    this.warn(`SECURITY: ${event}`, context);
  }

  // ユーザーアクションのログ
  userAction(action: string, userId: string, resource?: string, details?: Record<string, unknown>): void {
    this.info(`USER_ACTION: ${action}`, {
      userId,
      action,
      ...(resource ? { resource } : {}),
      ...(details || {})
    });
  }

  // 統一されたログ出力（console.logの代替）
  log(message: string, context?: LogContext): void {
    this.info(message, context);
  }

  // エラーログの統一化
  logError(message: string, error?: Error, context?: LogContext): void {
    this.error(message, error, context);
  }

  // 警告ログの統一化
  logWarning(message: string, context?: LogContext): void {
    this.warn(message, context);
  }

  // デバッグログの統一化
  logDebug(message: string, context?: LogContext): void {
    this.debug(message, context);
  }

  // データベース操作のログ
  database(operation: string, table: string, context?: LogContext): void {
    this.info(`DATABASE: ${operation} on ${table}`, context);
  }

  // API呼び出しのログ
  api(method: string, endpoint: string, statusCode: number, context?: LogContext): void {
    const level = statusCode >= 400 ? 'warn' : 'info';
    this[level](`API: ${method} ${endpoint} - ${statusCode}`, context);
  }
}

export const logger = new Logger();
/* eslint-enable no-console */
