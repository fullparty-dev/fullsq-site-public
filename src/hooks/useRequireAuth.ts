import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './useAuth';

interface UseRequireAuthOptions {
  redirectTo?: string;
  requireProfileComplete?: boolean;
  skip?: boolean;
}


export const useRequireAuth = (options: UseRequireAuthOptions = {}) => {
  const { redirectTo = '/auth/login', requireProfileComplete = false, skip = false } = options;
  const router = useRouter();
  const { isAuthenticated, isInitialized, isLoading, isProfileComplete, userData } = useAuth();


  useEffect(() => {
    console.log('🔍 useRequireAuth: アクセス制限チェック開始', {
      skip,
      isInitialized,
      isLoading,
      isAuthenticated,
      userData
    });

    // skipがtrueの場合は何もしない
    if (skip) {
      console.log('⏭️ useRequireAuth: skip=true、チェックをスキップ');
      return;
    }

    // 初期化が完了するまで待機
    if (!isInitialized || isLoading) {
      console.log('⏳ useRequireAuth: 初期化待機中...');
      return;
    }

    // 未認証の場合はリダイレクト
    if (!isAuthenticated) {
      console.log('🔐 useRequireAuth: 未認証、ログインページにリダイレクト');
      router.push(redirectTo);
      return;
    }

    // プロフィール完了が必要で、完了していない場合はリダイレクト
    if (requireProfileComplete && !isProfileComplete) {
      console.log('📝 useRequireAuth: プロフィール未完了、オンボーディングにリダイレクト');
      router.push('/onboarding');
      return;
    }

    console.log('✅ useRequireAuth: 全てのチェック通過');
  }, [isAuthenticated, isInitialized, isLoading, isProfileComplete, requireProfileComplete, redirectTo, router, skip]);

  return {
    isAuthenticated,
    isInitialized,
    isLoading,
    isProfileComplete,
    isReady: skip ? true : (isInitialized && !isLoading && isAuthenticated && (!requireProfileComplete || isProfileComplete)),
  };
};
