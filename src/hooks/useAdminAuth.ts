import { useEffect, useState } from 'react';

import { useAuth } from './useAuth';
import { getAuthToken } from '@/lib/auth';

/**
 * 管理画面専用の認証・権限チェックフック
 * 管理者権限チェックとloading状態を一括管理
 */
export const useAdminAuth = () => {
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // 初期化待ち
    if (!isInitialized) {
      setIsChecking(true);
      setIsAuthorized(false);
      return;
    }

    // 認証済みだがユーザーデータがまだ取得できていない
    if (isAuthenticated && userData === null) {
      setIsChecking(true);
      setIsAuthorized(false);
      return;
    }

    // 管理者権限チェック
    if (userData?.account?.role === 'admin') {
      setIsAuthorized(true);
      setIsChecking(false);
    } else {
      setIsAuthorized(false);
      setIsChecking(false);
      // 管理者でない場合はリダイレクト
      if (typeof window !== 'undefined') {
        window.location.href = '/';
      }
    }
  }, [isInitialized, isAuthenticated, userData]);

  return {
    isAuthorized,
    isChecking,
    userData,
    isInitialized,
    isAuthenticated,
  };
};

/**
 * 管理画面用の認証トークン取得ヘルパー
 * エラーハンドリングとloading状態管理を含む
 */
export const useAdminToken = () => {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchToken = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const authToken = await getAuthToken();
        if (!authToken) {
          setError('認証トークンが取得できません');
          setToken(null);
        } else {
          setToken(authToken);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '認証トークンの取得に失敗しました');
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchToken();
  }, []);

  return { token, isLoading, error };
};






