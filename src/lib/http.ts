// 汎用HTTPユーティリティ
// - タイムアウト付きfetch
// - 標準化エラー
// - JSONパースの安全化

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface StandardHttpError extends Error {
  status?: number;
  code?: string;
  details?: unknown;
}

export function createHttpError(message: string, options?: { status?: number; code?: string; details?: unknown }): StandardHttpError {
  const error = new Error(message) as StandardHttpError;
  if (options?.status !== undefined) error.status = options.status;
  if (options?.code !== undefined) error.code = options.code;
  if (options?.details !== undefined) error.details = options.details;
  return error;
}

export async function parseJsonSafe<T = unknown>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export interface FetchWithTimeoutOptions extends RequestInit {
  timeoutMs?: number;
}

export async function fetchWithTimeout(input: RequestInfo, init?: FetchWithTimeoutOptions): Promise<Response> {
  const existingSignal = init?.signal;
  
  // 既存のsignalが既に中断されている場合は即座にエラーを投げる
  if (existingSignal?.aborted) {
    throw createHttpError('リクエストは既に中断されています', { code: 'ABORTED' });
  }

  const controller = new AbortController();
  const timeoutMs = init?.timeoutMs ?? 10000;
  const id = setTimeout(() => controller.abort(), timeoutMs);

  // 既存のsignalがある場合は、それを監視して新しいcontrollerも中断する
  let abortListener: (() => void) | undefined;
  
  if (existingSignal) {
    abortListener = () => {
      controller.abort();
    };
    existingSignal.addEventListener('abort', abortListener);
  }

  // signalを組み合わせる（AbortSignal.any()が利用可能な場合は使用）
  let combinedSignal: AbortSignal;
  // AbortSignal.any()は新しいAPIで、TypeScriptの型定義にまだ含まれていない可能性があるため、型アサーションを使用
  type AbortSignalStatic = typeof AbortSignal & {
    any?: (signals: AbortSignal[]) => AbortSignal;
  };
  const AbortSignalStatic = AbortSignal as AbortSignalStatic;
  if (existingSignal && AbortSignalStatic.any && typeof AbortSignalStatic.any === 'function') {
    // AbortSignal.any()を使用（Chrome 120+, Firefox 128+など）
    try {
      combinedSignal = AbortSignalStatic.any([existingSignal, controller.signal]);
    } catch {
      // フォールバック: 既存のsignalを使用
      combinedSignal = existingSignal;
    }
  } else {
    // フォールバック: 既存のsignalがある場合はそれを使用、なければcontrollerのsignalを使用
    combinedSignal = existingSignal || controller.signal;
  }

  try {
    const response = await fetch(input, { 
      ...init, 
      signal: combinedSignal 
    });
    return response;
  } catch (error) {
    // AbortErrorを適切に処理
    if (error instanceof Error && error.name === 'AbortError') {
      // タイムアウトか手動キャンセルかを判定
      const isTimeout = !existingSignal?.aborted;
      clearTimeout(id);
      if (existingSignal && abortListener) {
        existingSignal.removeEventListener('abort', abortListener);
      }
      throw createHttpError(
        isTimeout 
          ? `リクエストがタイムアウトしました（${timeoutMs}ms）`
          : 'リクエストが中断されました',
        { code: 'ABORTED' }
      );
    }
    // その他のエラーは再スロー
    throw error;
  } finally {
    clearTimeout(id);
    if (existingSignal && abortListener) {
      existingSignal.removeEventListener('abort', abortListener);
    }
  }
}

export async function requestJson<T = unknown>(
  url: string,
  options: FetchWithTimeoutOptions = {}
): Promise<T> {
  try {
    const response = await fetchWithTimeout(url, options);

    if (!response.ok) {
      const data = await parseJsonSafe<{ error?: string; message?: string }>(response);
      throw createHttpError(data?.error || data?.message || 'リクエストに失敗しました', {
        status: response.status,
        details: data ?? undefined,
      });
    }

    const data = await parseJsonSafe<T>(response);
    if (data === null) {
      throw createHttpError('JSONの解析に失敗しました', { status: response.status });
    }
    return data;
  } catch (error) {
    // AbortErrorやStandardHttpErrorはそのまま再スロー
    if (error instanceof Error && (error.name === 'AbortError' || 'code' in error)) {
      throw error;
    }
    // その他のエラーはラップ
    throw createHttpError(
      error instanceof Error ? error.message : 'リクエストに失敗しました',
      { code: 'NETWORK_ERROR' }
    );
  }
}

export async function requestJsonWithAuth<T = unknown>(
  url: string,
  options: FetchWithTimeoutOptions = {}
): Promise<T> {
  const { getAuthHeaders } = await import('@/lib/auth');
  const headers = await getAuthHeaders();
  const mergedHeaders = {
    'Content-Type': 'application/json',
    ...headers,
    ...(options.headers || {}),
  } as HeadersInit;

  return requestJson<T>(url, { ...options, headers: mergedHeaders });
}

// 統一されたAbortController管理
export class RequestManager {
  private controllers = new Map<string, AbortController>();

  createController(key: string): AbortController {
    // 既存のコントローラーをキャンセル
    this.cancelRequest(key);
    
    const controller = new AbortController();
    this.controllers.set(key, controller);
    return controller;
  }

  cancelRequest(key: string): void {
    const controller = this.controllers.get(key);
    if (controller) {
      controller.abort();
      this.controllers.delete(key);
    }
  }

  cancelAllRequests(): void {
    for (const [, controller] of this.controllers) {
      controller.abort();
    }
    this.controllers.clear();
  }

  getController(key: string): AbortController | undefined {
    return this.controllers.get(key);
  }
}

// グローバルなリクエスト管理インスタンス
export const requestManager = new RequestManager();


