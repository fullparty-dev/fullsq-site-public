'use client';

import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from './toast';

export function GlobalError() {
  const { error, clearError } = useAuth();
  const toast = useToast();

  useEffect(() => {
    if (error) {
      // 重要なエラーは無期限で表示（手動消去のみ）
      toast.error('認証エラー', error.message, 0);
      clearError();
    }
  }, [error, clearError, toast]);

  return null;
}
