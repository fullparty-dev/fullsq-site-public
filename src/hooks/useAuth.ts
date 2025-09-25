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
    clearAuth,
  } = useAuthStore();

  const handleLogin = useCallback(async (email: string, password: string) => {
    const error = await login(email, password);
    if (!error) {
      router.push('/home/participating');
    }
    return error;
  }, [login, router]);

  const handleLogout = useCallback(async () => {
    try {
      const error = await logout();
      return error;
    } catch (error) {
      console.error('useAuth: ログアウト処理エラー:', error);
      return { message: 'ログアウト処理中にエラーが発生しました' };
    }
  }, [logout]);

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
    clearAuth,
    
    // ユーティリティ
    isLoggedIn: isAuthenticated && !!user,
    isProfileComplete: userData?.isFirstLoginComplete ?? false,
  };
};
