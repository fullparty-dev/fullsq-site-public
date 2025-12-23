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
    const errorObj = error as { message: string; code?: string };
    
    // ログインエラーの場合、ユーザーフレンドリーなメッセージに変換
    if (errorObj.message === 'Invalid login credentials') {
      return { 
        message: 'メールアドレスまたはパスワードが正しくありません', 
        ...(errorObj.code ? { code: errorObj.code } : {})
      };
    }
    
    // その他のエラーメッセージも改善
    if (errorObj.message.includes('Email not confirmed')) {
      return { 
        message: 'メールアドレスの確認が必要です。確認メールをご確認ください', 
        ...(errorObj.code ? { code: errorObj.code } : {})
      };
    }
    
    if (errorObj.message.includes('Too many requests')) {
      return { 
        message: 'リクエストが多すぎます。しばらく時間をおいてから再試行してください', 
        ...(errorObj.code ? { code: errorObj.code } : {})
      };
    }

    // 漏洩パスワード保護（HaveIBeenPwned 連携）によるエラーの場合
    // メッセージやコードは将来変更される可能性があるため、代表的なキーワードで判定する
    const lowerMessage = errorObj.message.toLowerCase();
    if (
      lowerMessage.includes('pwned') ||
      lowerMessage.includes('data breach') ||
      lowerMessage.includes('compromised') ||
      (lowerMessage.includes('password') && lowerMessage.includes('leaked'))
    ) {
      return {
        message: 'このパスワードは安全ではありません。別のパスワードを設定してください',
        ...(errorObj.code ? { code: errorObj.code } : {})
      };
    }
    
    return { 
      message: errorObj.message, 
      ...(errorObj.code ? { code: errorObj.code } : {})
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
