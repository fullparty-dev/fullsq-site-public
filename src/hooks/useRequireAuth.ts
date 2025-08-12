import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './useAuth';

interface UseRequireAuthOptions {
  redirectTo?: string;
  requireProfileComplete?: boolean;
}

export const useRequireAuth = (options: UseRequireAuthOptions = {}) => {
  const { redirectTo = '/auth/login', requireProfileComplete = false } = options;
  const router = useRouter();
  const { isAuthenticated, isInitialized, isLoading, isProfileComplete } = useAuth();

  useEffect(() => {
    // 初期化が完了するまで待機
    if (!isInitialized || isLoading) {
      return;
    }

    // 未認証の場合はリダイレクト
    if (!isAuthenticated) {
      router.push(redirectTo);
      return;
    }

    // プロフィール完了が必要で、完了していない場合はリダイレクト
    if (requireProfileComplete && !isProfileComplete) {
      router.push('/onboarding');
      return;
    }
  }, [isAuthenticated, isInitialized, isLoading, isProfileComplete, requireProfileComplete, redirectTo, router]);

  return {
    isAuthenticated,
    isInitialized,
    isLoading,
    isProfileComplete,
    isReady: isInitialized && !isLoading && isAuthenticated && (!requireProfileComplete || isProfileComplete),
  };
};
