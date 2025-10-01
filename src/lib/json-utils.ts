// JSON処理の共通化ユーティリティ
// Phase 0.2: 本番環境の最適化

export interface JsonParseResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export function safeJsonParse<T = unknown>(jsonString: string): JsonParseResult<T> {
  try {
    const data = JSON.parse(jsonString) as T;
    return { success: true, data };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'JSON解析エラー' 
    };
  }
}

export function safeJsonStringify<T = unknown>(data: T, space?: number): JsonParseResult<string> {
  try {
    const jsonString = JSON.stringify(data, null, space);
    return { success: true, data: jsonString };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'JSON文字列化エラー' 
    };
  }
}

export function parseJsonWithDefault<T = unknown>(
  jsonString: string, 
  defaultValue: T
): T {
  const result = safeJsonParse<T>(jsonString);
  return result.success ? result.data! : defaultValue;
}

export function stringifyJsonWithDefault<T = unknown>(
  data: T, 
  defaultValue: string = '{}'
): string {
  const result = safeJsonStringify(data);
  return result.success ? result.data! : defaultValue;
}

// localStorage/sessionStorage用の安全なJSON処理
export function getJsonFromStorage<T = unknown>(
  key: string, 
  defaultValue: T,
  storage: Storage = localStorage
): T {
  try {
    const item = storage.getItem(key);
    if (!item) return defaultValue;
    
    const result = safeJsonParse<T>(item);
    return result.success ? result.data! : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function setJsonToStorage<T = unknown>(
  key: string, 
  data: T,
  storage: Storage = localStorage
): boolean {
  try {
    const result = safeJsonStringify(data);
    if (result.success) {
      storage.setItem(key, result.data!);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// 深い比較用のJSON文字列化
export function deepEqual<T>(a: T, b: T): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}
