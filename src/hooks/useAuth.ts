import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

export const useAuth = () => {
  const router = useRouter();
  const {
    user,
    userData,
    isAuthenticated,
    isLoading,
    isInitialized,
    isLoggingOut,
    error,
    login,
    logout,
    signup,
    fetchUserData,
    updateProfile,
    clearError,
  } = useAuthStore();

  const handleLogin = useCallback(async (email: string, password: string) => {
    const error = await login(email, password);
    if (!error) {
      router.push('/home');
    }
    return error;
  }, [login, router]);

  const handleLogout = useCallback(async () => {
    try {
      console.log('useAuth: ログアウト開始');
      const error = await logout();
      console.log('useAuth: ログアウト結果:', error);
      
      if (!error) {
        console.log('useAuth: ログアウト成功、リダイレクト実行');
        // ログアウト成功時はログインページにリダイレクト
        router.push('/auth/login');
      } else {
        console.error('useAuth: ログアウトエラー:', error);
      }
      return error;
    } catch (error) {
      console.error('useAuth: ログアウト処理エラー:', error);
      console.error('useAuth: キャッチしたエラーの詳細:', {
        name: (error as Error)?.name,
        message: (error as Error)?.message,
        stack: (error as Error)?.stack
      });
      return { message: 'ログアウト処理中にエラーが発生しました' };
    }
  }, [logout, router]);

  const handleSignup = useCallback(async (email: string, password: string, displayId?: string) => {
    const error = await signup(email, password, displayId);
    if (!error) {
      // メール認証待ちの場合はリダイレクトしない
      // ユーザーは登録ページに留まり、メール確認を促す
    }
    return error;
  }, [signup]);

  const handleUpdateProfile = useCallback(async (data: { name: string; bio?: string; devices?: string[] }) => {
    return await updateProfile(data);
  }, [updateProfile]);

  return {
    // 状態
    user,
    userData,
    isAuthenticated,
    isLoading,
    isInitialized,
    isLoggingOut,
    error,
    
    // アクション
    login: handleLogin,
    logout: handleLogout,
    signup: handleSignup,
    fetchUserData,
    updateProfile: handleUpdateProfile,
    clearError,
    
    // ユーティリティ
    isLoggedIn: isAuthenticated && !!user,
    isProfileComplete: userData?.isFirstLoginComplete ?? false,
  };
};
