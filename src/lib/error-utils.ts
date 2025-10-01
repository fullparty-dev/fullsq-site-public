// エラーハンドリングの統一化ユーティリティ
// Phase 0.3: セキュリティ・品質の緊急修正

export interface StandardError {
  message: string;
  code: string;
  status: number;
  details?: unknown;
  timestamp: string;
  context: string;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: unknown;
  public readonly timestamp: string;
  public readonly context: string;

  constructor(
    message: string,
    options: {
      code?: string;
      status?: number;
      details?: unknown;
      context?: string;
    } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.code = options.code || 'UNKNOWN_ERROR';
    this.status = options.status || 500;
    this.details = options.details;
    this.timestamp = new Date().toISOString();
    this.context = options.context || '';
  }

  toStandardError(): StandardError {
    return {
      message: this.message,
      code: this.code,
      status: this.status,
      details: this.details,
      timestamp: this.timestamp,
      context: this.context,
    };
  }
}

// エラーコードの定数
export const ERROR_CODES = {
  // 認証関連
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  AUTH_INVALID_TOKEN: 'AUTH_INVALID_TOKEN',
  AUTH_EXPIRED_TOKEN: 'AUTH_EXPIRED_TOKEN',
  
  // バリデーション関連
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  VALIDATION_REQUIRED: 'VALIDATION_REQUIRED',
  VALIDATION_INVALID_FORMAT: 'VALIDATION_INVALID_FORMAT',
  
  // リソース関連
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS: 'RESOURCE_ALREADY_EXISTS',
  RESOURCE_ACCESS_DENIED: 'RESOURCE_ACCESS_DENIED',
  
  // システム関連
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
} as const;

// エラーファクトリー関数
export function createAuthError(message: string, context?: string): AppError {
  return new AppError(message, {
    code: ERROR_CODES.AUTH_REQUIRED,
    status: 401,
    context: context || '',
  });
}

export function createValidationError(message: string, details?: unknown, context?: string): AppError {
  return new AppError(message, {
    code: ERROR_CODES.VALIDATION_ERROR,
    status: 400,
    details,
    context: context || '',
  });
}

export function createNotFoundError(message: string, context?: string): AppError {
  return new AppError(message, {
    code: ERROR_CODES.RESOURCE_NOT_FOUND,
    status: 404,
    context: context || '',
  });
}

export function createInternalError(message: string, details?: unknown, context?: string): AppError {
  return new AppError(message, {
    code: ERROR_CODES.INTERNAL_ERROR,
    status: 500,
    details,
    context: context || '',
  });
}

// エラーハンドリングの統一化
export function handleError(error: unknown, context?: string): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    return new AppError(error.message, {
      code: ERROR_CODES.INTERNAL_ERROR,
      status: 500,
      details: error.stack,
      context: context || '',
    });
  }

  return new AppError('不明なエラーが発生しました', {
    code: ERROR_CODES.INTERNAL_ERROR,
    status: 500,
    details: error,
    context: context || '',
  });
}

// エラーレスポンスの統一化
export function createErrorResponse(error: AppError) {
  return {
    success: false,
    error: error.message,
    code: error.code,
    status: error.status,
    timestamp: error.timestamp,
    ...(error.details ? { details: error.details } : {}),
    ...(error.context ? { context: error.context } : {}),
  };
}

// 非同期関数のエラーハンドリング
export async function withErrorHandling<T>(
  fn: () => Promise<T>,
  context?: string
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw handleError(error, context);
  }
}

// APIレスポンスのエラーハンドリング
export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: unknown;
  message?: string;
}

/**
 * APIレスポンスからエラーを抽出して統一エラーに変換
 */
export function handleApiError(response: Response, data: ApiErrorResponse): AppError {
  const message = data.error || data.message || 'リクエストが失敗しました';
  const code = data.code || `HTTP_${response.status}`;
  
  return new AppError(message, {
    code,
    status: response.status,
    details: data.details,
    context: `${response.url}`,
  });
}

/**
 * try-catchブロックで使用する統一エラーハンドラー
 * UIでのエラー表示に適した形式に変換
 */
export function getErrorMessage(error: unknown, fallback: string = '予期しないエラーが発生しました'): string {
  if (error instanceof AppError) {
    return error.message;
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  if (typeof error === 'string') {
    return error;
  }
  
  return fallback;
}

/**
 * エラーの詳細情報を取得（デバッグ用）
 */
export function getErrorDetails(error: unknown): string | undefined {
  if (error instanceof AppError && error.details) {
    return typeof error.details === 'string' 
      ? error.details 
      : JSON.stringify(error.details);
  }
  
  if (error instanceof Error && error.stack) {
    return error.stack;
  }
  
  return undefined;
}
