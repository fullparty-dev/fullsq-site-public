// ログ出力用のユーティリティ
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogContext {
  userId?: string;
  action?: string;
  resource?: string;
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

  info(message: string, context?: LogContext): void {
    console.log(this.formatMessage('info', message, context));
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.formatMessage('warn', message, context));
  }

  error(message: string, error?: Error, context?: LogContext): void {
    const errorInfo = error ? ` | Error: ${error.message} | Stack: ${error.stack}` : '';
    console.error(this.formatMessage('error', message + errorInfo, context));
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
