import { useCallback, useRef } from 'react';
import { useState } from 'react';

/**
 * 無限ロード防止用のデバウンス制御
 */
export function useDebounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  return useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => func(...args), delay);
    },
    [func, delay]
  );
}

/**
 * API呼び出しの重複防止
 */
export function useRequestControl() {
  const pendingRequests = useRef<Set<string>>(new Set());

  const executeRequest = useCallback(
    async <T>(
      key: string,
      requestFn: () => Promise<T>,
      options?: { timeout?: number }
    ): Promise<T> => {
      // 既に同じリクエストが実行中の場合は待機
      if (pendingRequests.current.has(key)) {
        throw new Error('Request already in progress');
      }

      pendingRequests.current.add(key);

      try {
        const timeout = options?.timeout || 10000; // デフォルト10秒
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Request timeout')), timeout);
        });

        const result = await Promise.race([requestFn(), timeoutPromise]);
        return result;
      } finally {
        pendingRequests.current.delete(key);
      }
    },
    []
  );

  const isRequestPending = useCallback((key: string) => {
    return pendingRequests.current.has(key);
  }, []);

  return { executeRequest, isRequestPending };
}

/**
 * 無限ループ防止用のカウンター
 */
export function useInfiniteLoopPrevention(maxIterations: number = 100) {
  const iterationCount = useRef(0);

  const checkIteration = useCallback(() => {
    iterationCount.current++;
    if (iterationCount.current > maxIterations) {
      console.error('Infinite loop detected, stopping execution');
      throw new Error('Infinite loop detected');
    }
  }, [maxIterations]);

  const resetIteration = useCallback(() => {
    iterationCount.current = 0;
  }, []);

  return { checkIteration, resetIteration };
}

/**
 * ローディング状態の管理
 */
export function useLoadingState(initialState: boolean = false) {
  const [isLoading, setIsLoading] = useState(initialState);
  const [error, setError] = useState<string | null>(null);
  const loadingTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

  const startLoading = useCallback(() => {
    setError(null);
    setIsLoading(true);
    
    // 長時間のローディングを防ぐ
    loadingTimeout.current = setTimeout(() => {
      setIsLoading(false);
      setError('Loading timeout');
    }, 30000); // 30秒でタイムアウト
  }, []);

  const stopLoading = useCallback((errorMessage?: string) => {
    if (loadingTimeout.current) {
      clearTimeout(loadingTimeout.current);
    }
    setIsLoading(false);
    if (errorMessage) {
      setError(errorMessage);
    }
  }, []);

  return {
    isLoading,
    error,
    startLoading,
    stopLoading,
  };
}
