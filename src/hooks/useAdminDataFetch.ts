import { useCallback, useState } from 'react';

import { getAuthToken } from '@/lib/auth';
import { useToast } from '@/components/ui/toast';

/**
 * 管理画面用のデータ取得フック
 * トークン取得、エラーハンドリング、loading状態を統一管理
 */
export const useAdminDataFetch = <T = unknown>() => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const fetchData = useCallback(async (
    url: string,
    options: RequestInit = {}
  ): Promise<T | null> => {
    setLoading(true);
    setError(null);

    try {
      const token = await getAuthToken();
      if (!token) {
        const errorMsg = '認証トークンが取得できません。再ログインしてください。';
        setError(errorMsg);
        toast.error('エラー', errorMsg);
        setLoading(false);
        return null;
      }

      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'リクエストに失敗しました' }));
        const errorMsg = errorData.error || `HTTP error! status: ${response.status}`;
        setError(errorMsg);
        toast.error('エラー', errorMsg);
        setLoading(false);
        return null;
      }

      const data = await response.json();
      setError(null);
      setLoading(false);
      return data as T;

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'データの取得に失敗しました';
      setError(errorMsg);
      toast.error('エラー', errorMsg);
      setLoading(false);
      return null;
    }
  }, []); // toastは安定しているため依存配列から除外

  return {
    fetchData,
    loading,
    error,
    setLoading,
    setError,
  };
};

