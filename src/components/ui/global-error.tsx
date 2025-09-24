'use client';

import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from './toast';

export function GlobalError() {
  const { error, clearError } = useAuth();
  const toast = useToast();

  useEffect(() => {
    if (error) {
      let title = '認証エラー';

      // ネットワーク接続エラーの場合
      if ('code' in error && error.code === 'network_connection_error') {
        title = 'ネットワーク接続エラー';
      }

      // すべてのエラーを手動消去（durationを渡さない）
      toast.error(title, error.message);
      clearError();
    }
  }, [error, clearError, toast]);

  return null;
}
