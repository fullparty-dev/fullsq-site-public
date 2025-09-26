import { useCallback, useRef } from 'react';

/**
 * デバウンス機能付きコールバック
 * 短時間で複数回呼ばれた場合、最後の呼び出しのみを実行
 */
export function useDebounce<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  return useCallback((...args: Parameters<T>) => {
    // 前のタイマーをクリア
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // 新しいタイマーを設定
    timeoutRef.current = setTimeout(() => {
      callback(...args);
    }, delay);
  }, [callback, delay]);
}

/**
 * 短時間の重複呼び出しを防ぐスロットリング
 * 指定時間内は最初の呼び出しのみを実行
 */
export function useThrottle<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const lastCallTimeRef = useRef<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  return useCallback((...args: Parameters<T>) => {
    const now = Date.now();
    const timeSinceLastCall = now - lastCallTimeRef.current;

    if (timeSinceLastCall >= delay) {
      // 即座に実行
      lastCallTimeRef.current = now;
      callback(...args);
    } else {
      // 残り時間後に実行
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      const remainingTime = delay - timeSinceLastCall;
      timeoutRef.current = setTimeout(() => {
        lastCallTimeRef.current = Date.now();
        callback(...args);
      }, remainingTime);
    }
  }, [callback, delay]);
}

/**
 * API呼び出し専用のデバウンス
 * レスポンス中は新しい呼び出しを無視
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useApiDebounce<T extends (...args: unknown[]) => Promise<any>>(
  apiCall: T,
  delay: number = 300
): [(...args: Parameters<T>) => Promise<ReturnType<T> | null>, boolean] {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingRef = useRef<boolean>(false);

  const debouncedCall = useCallback(async (...args: Parameters<T>): Promise<ReturnType<T> | null> => {
    // 既にAPI呼び出し中の場合はスキップ
    if (pendingRef.current) {
      console.log('🚫 API呼び出し中のため新しいリクエストをスキップ');
      return null;
    }

    return new Promise((resolve) => {
      // 前のタイマーをクリア
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // デバウンス実行
      timeoutRef.current = setTimeout(async () => {
        try {
          pendingRef.current = true;
          console.log('🔄 デバウンスされたAPI呼び出しを実行');
          const result = await apiCall(...args);
          resolve(result);
        } catch (error) {
          console.error('❌ デバウンスAPI呼び出しエラー:', error);
          resolve(null);
        } finally {
          pendingRef.current = false;
        }
      }, delay);
    });
  }, [apiCall, delay]);

  return [debouncedCall, pendingRef.current];
}
