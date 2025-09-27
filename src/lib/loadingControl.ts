import { useCallback, useRef } from 'react';
import { useState } from 'react';

/**
 * デバウンス制御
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
 * ローディング状態の管理
 */
export function useLoadingState(initialState: boolean = false) {
  const [isLoading, setIsLoading] = useState(initialState);
  const [error, setError] = useState<string | null>(null);

  const startLoading = useCallback(() => {
    setError(null);
    setIsLoading(true);
  }, []);

  const stopLoading = useCallback((errorMessage?: string) => {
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