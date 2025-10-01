import { useCallback } from 'react';
import { useState } from 'react';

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