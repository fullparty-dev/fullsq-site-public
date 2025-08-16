import { supabase } from './supabase';

/**
 * 認証トークンを取得
 */
export const getAuthToken = async (): Promise<string | null> => {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
};

/**
 * 認証ヘッダーを取得
 */
export const getAuthHeaders = async (): Promise<Record<string, string>> => {
  const token = await getAuthToken();
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

/**
 * 現在のユーザーを取得
 */
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};

/**
 * 認証状態をチェック
 */
export const checkAuth = async (): Promise<boolean> => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session?.user;
  } catch {
    return false;
  }
};

/**
 * 認証エラーを統一フォーマットに変換
 */
export const formatAuthError = (error: unknown): { message: string; code?: string } => {
  if (typeof error === 'string') {
    return { message: error };
  }
  
  if (error && typeof error === 'object' && 'message' in error) {
    return { 
      message: (error as { message: string }).message, 
      code: (error as { code?: string }).code 
    };
  }
  
  return { message: '認証エラーが発生しました' };
};

/**
 * 認証が必要なAPIリクエスト用のfetch関数
 */
export const authFetch = async (url: string, options: RequestInit = {}) => {
  const headers = await getAuthHeaders();
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'リクエストに失敗しました' }));
    throw new Error(error.message || 'リクエストに失敗しました');
  }

  return response;
};

/**
 * ページロード時の認証状態リセット
 * フォーカスが外れた後の認証状態の不整合を防ぐ
 */
export const resetAuthOnPageLoad = () => {
  if (typeof window !== 'undefined') {
    // Supabaseの実際のストレージキーをチェック
    const hasStoredSession = Object.keys(sessionStorage).some(key => key.startsWith('sb-')) ||
                            Object.keys(localStorage).some(key => key.startsWith('sb-'));
    
    // セッションが存在しない場合のみリセット
    if (!hasStoredSession) {
      // 認証状態をリセット
      supabase.auth.signOut();
    }
  }
};
