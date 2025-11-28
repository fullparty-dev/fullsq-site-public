// エラーハンドリングの統一化フック
// Phase 2.2: エラーハンドリングの共通化

import { useCallback } from 'react';

import { useToast } from '@/components/ui/toast';
import { getErrorMessage, getErrorDetails } from '@/lib/error-utils';

export interface ErrorHandlerOptions {
  showToast?: boolean;
  defaultMessage?: string;
  showDetails?: boolean;
}

/**
 * エラーハンドリングを統一化するフック
 */
export function useErrorHandler() {
  const toast = useToast();

  /**
   * エラーを処理してトースト通知を表示
   */
  const handleError = useCallback((
    error: unknown,
    options: ErrorHandlerOptions = {}
  ) => {
    const {
      showToast = true,
      defaultMessage = '予期しないエラーが発生しました',
      showDetails = false,
    } = options;

    const message = getErrorMessage(error, defaultMessage);
    const details = showDetails ? getErrorDetails(error) : undefined;

    if (showToast) {
      toast.error('エラー', details || message);
    }

    return message;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // toastは安定しているため依存配列から除外

  /**
   * 成功メッセージを表示
   */
  const handleSuccess = useCallback((message: string, description?: string) => {
    toast.success(message, description);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // toastは安定しているため依存配列から除外

  /**
   * 警告メッセージを表示
   */
  const handleWarning = useCallback((message: string, description?: string) => {
    toast.error('警告', description || message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // toastは安定しているため依存配列から除外

  /**
   * API呼び出しをラップしてエラーハンドリング
   */
  const withErrorHandling = useCallback(async <T>(
    apiCall: () => Promise<T>,
    options: ErrorHandlerOptions = {}
  ): Promise<T | null> => {
    try {
      return await apiCall();
    } catch (error) {
      handleError(error, options);
      return null;
    }
  }, [handleError]);

  return {
    handleError,
    handleSuccess,
    handleWarning,
    withErrorHandling,
  };
}

