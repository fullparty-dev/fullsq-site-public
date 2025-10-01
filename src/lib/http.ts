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
  const controller = new AbortController();
  const timeoutMs = init?.timeoutMs ?? 10000;
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(id);
  }
}

export async function requestJson<T = unknown>(
  url: string,
  options: FetchWithTimeoutOptions = {}
): Promise<T> {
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


