// APIルートでよく使われる共通処理のヘルパー関数
import { NextRequest, NextResponse } from 'next/server';
import { z, ZodSchema } from 'zod';
import { logger } from './logger';

/**
 * リクエスト情報オブジェクトを生成する
 * ログ記録用の共通フォーマット
 */
export function createRequestInfo(request: NextRequest): {
  method: string;
  url: string;
  path: string;
  userAgent: string;
  ip: string;
  timestamp: string;
  headers: Record<string, string>;
  queryParams: Record<string, string>;
} {
  const url = new URL(request.url);
  return {
    method: request.method,
    url: request.url,
    path: url.pathname,
    userAgent: request.headers.get('user-agent') || 'unknown',
    ip: request.headers.get('x-forwarded-for') || 'unknown',
    timestamp: new Date().toISOString(),
    headers: {},
    queryParams: {}
  };
}

/**
 * リクエストボディをJSONとしてパースする
 * エラー時は適切なエラーレスポンスを返す
 */
export async function parseJsonBody<T = unknown>(
  request: NextRequest,
  context?: string
): Promise<{ body: T; error?: NextResponse }> {
  try {
    const body = await request.json() as T;
      return { body };
    } catch (_error) {
      const contextName = context || 'request';
    logger.security(`Invalid JSON in ${contextName}`, {
      userAgent: request.headers.get('user-agent')
    });
    
    return {
      body: undefined as T,
      error: NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    };
  }
}

/**
 * Zodスキーマでバリデーションを行う
 * エラー時は適切なエラーレスポンスを返す
 */
export function validateWithSchema<T>(
  schema: ZodSchema<T>,
  data: unknown,
  request: NextRequest,
  context?: string
): { data?: T; error?: NextResponse } {
  try {
    const validated = schema.parse(data);
    return { data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const contextName = context || 'validation';
      logger.security(`Invalid input in ${contextName}`, {
        errors: error.issues,
        userAgent: request.headers.get('user-agent')
      });
      
      return {
        error: NextResponse.json(
          {
            error: 'Invalid input data',
            details: error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
          },
          { status: 400 }
        )
      };
    }
    // ZodError以外のエラーは再スロー
    throw error;
  }
}

/**
 * JSONパースとZodバリデーションを一度に行う
 * エラー時は適切なエラーレスポンスを返す
 */
export async function parseAndValidate<T>(
  request: NextRequest,
  schema: ZodSchema<T>,
  context?: string
): Promise<{ data?: T; error?: NextResponse }> {
  // JSONパース
  const { body, error: parseError } = await parseJsonBody(request, context);
  if (parseError) {
    return { error: parseError };
  }
  
  // バリデーション
  return validateWithSchema(schema, body, request, context);
}

/**
 * safeParseを使用したバリデーション（エラーをスローしない）
 * エラー時は適切なエラーレスポンスを返す
 */
export function validateWithSafeParse<T>(
  schema: ZodSchema<T>,
  data: unknown,
  _request: NextRequest,
  context?: string
): { data?: T; error?: NextResponse } {
  const result = schema.safeParse(data);
  
  if (!result.success) {
    const contextName = context || 'validation';
    logger.warn(`Invalid ${contextName} data`, {
      errors: result.error.issues
    });
    
    return {
      error: NextResponse.json(
        {
          error: 'Validation failed',
          details: result.error.issues
        },
        { status: 400 }
      )
    };
  }
  
  return { data: result.data };
}

