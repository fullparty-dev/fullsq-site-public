import { create } from 'zustand'
import type {
  User as AppUser,
  UserGameProfile,
  UserSettings,
  UserAccount,
} from "@/types/schema";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import { supabase } from '../lib/supabase'
import { getAuthToken, formatAuthError } from '../lib/auth'

// プライベートブラウジングモードを検出する関数
const detectPrivateMode = async (): Promise<boolean> => {
  try {
    // localStorage が利用可能かテスト
    const testKey = '__private_mode_test__'
    localStorage.setItem(testKey, 'test')
    localStorage.removeItem(testKey)
    return false
  } catch {
    return true
  }
}

// 認証エラーの型定義
export interface AuthError {
  message: string;
  code?: string;
}

interface AuthUserData extends AppUser {
  account?: UserAccount;
  gameProfile?: UserGameProfile;
  settings?: UserSettings;
}

interface AuthState {
  user: SupabaseAuthUser | null
  userData: AuthUserData | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
  isLoggingOut: boolean
  error: AuthError | null
  login: (email: string, password: string) => Promise<AuthError | null>
  logout: () => Promise<AuthError | null>
  signup: (email: string, password: string, displayId?: string) => Promise<AuthError | null>
  setUser: (user: SupabaseAuthUser | null) => void
  fetchUserData: () => Promise<AuthError | null>
  updateProfile: (data: { name: string; bio?: string; devices?: string[] }) => Promise<AuthError | null>
  initialize: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  userData: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  isLoggingOut: false,
  error: null,

  setUser: (user) => {
    set({ user, isAuthenticated: !!user })
  },

  initialize: async () => {
    set({ isLoading: true })
    try {
      // Safariのプライベートブラウジングモードを検出
      const isPrivateMode = await detectPrivateMode()
      if (isPrivateMode) {
        console.warn('プライベートブラウジングモードが検出されました。認証機能が制限される可能性があります。')
      }
      
      // セッション整合性チェック
      if (typeof window !== 'undefined') {
        const hasStoredSession = Object.keys(sessionStorage).some(key => key.startsWith('sb-')) ||
                                Object.keys(localStorage).some(key => key.startsWith('sb-'));
        if (!hasStoredSession) {
          set({ 
            user: null, 
            userData: null,
            isAuthenticated: false,
            isLoading: false,
            isInitialized: true
          })
          return;
        }
      }
      
      // 現在のセッションを取得
      const { data: { session }, error } = await supabase.auth.getSession()
      
      if (error) {
        console.error('Session error:', error)
        set({ isLoading: false, isInitialized: true })
        return
      }

      if (session?.user) {
        set({ 
          user: session.user, 
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true
        })
        // ユーザー情報を取得
        await get().fetchUserData()
      } else {
        set({ 
          user: null, 
          isAuthenticated: false,
          isLoading: false,
          isInitialized: true
        })
      }

              // 認証状態の変更を監視（重複処理を統合）
      supabase.auth.onAuthStateChange(async (event, session) => {
        console.log('🔄 Auth state change:', event, session?.user?.id, session?.user?.email);
        
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session?.user) {
          // 既に同じユーザーでログイン済みの場合は処理をスキップ
          const currentUser = get().user;
          console.log('🔍 Current user vs session user:', {
            currentUserId: currentUser?.id,
            sessionUserId: session.user.id,
            currentUserEmail: currentUser?.email,
            sessionUserEmail: session.user.email,
            isAuthenticated: get().isAuthenticated,
            event
          });
          
          if (currentUser?.id === session.user.id && get().isAuthenticated && event !== 'USER_UPDATED') {
            console.log('⏭️ User already authenticated, skipping duplicate login');
            return;
          }
          
          // USER_UPDATEDイベントの場合は、メールアドレスが変更されている可能性があるため処理を続行
          if (event === 'USER_UPDATED') {
            console.log('📧 USER_UPDATED event detected, checking for email change...');
            console.log('📧 Old email:', currentUser?.email, 'New email:', session.user.email);
          }
          
          console.log('✅ Setting new user state:', session.user.email);
          set({ 
            user: session.user, 
            isAuthenticated: true,
            error: null,
            isLoading: true
          })
          
          try {
            console.log('📊 Fetching user data...');
            await get().fetchUserData()
            
            // ログイン回数を更新（重複を防ぐ）
            const token = await getAuthToken()
            if (token && event !== 'USER_UPDATED') {
              await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              })
            }
            
            // USER_UPDATEDイベントの場合は、セッションを強制リフレッシュ
            if (event === 'USER_UPDATED') {
              console.log('🔄 Refreshing session after USER_UPDATED...');
              try {
                const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
                if (refreshError) {
                  console.warn('⚠️ Session refresh error:', refreshError);
                } else {
                  console.log('✅ Session refreshed successfully');
                  // セッションリフレッシュ後、少し遅延してからユーザーデータを再取得
                  setTimeout(async () => {
                    console.log('🔄 Re-fetching user data after session refresh...');
                    await get().fetchUserData();
                  }, 1000);
                }
              } catch (refreshException) {
                console.warn('⚠️ Session refresh exception:', refreshException);
              }
            }
          } catch (error) {
            console.warn('❌ Error during auth state change:', error)
          } finally {
            console.log('✅ Auth state change completed, setting isLoading to false');
            set({ isLoading: false })
          }
          
          // メール認証完了時の自動リダイレクト（重複を防ぐ）
          if (typeof window !== 'undefined' && event === 'SIGNED_IN') {
            const currentPath = window.location.pathname
            if (!currentPath.includes('/auth/verify') && !currentPath.includes('/home')) {
              // 即座にリダイレクトせず、少し遅延させる
              setTimeout(() => {
                window.location.href = '/home'
              }, 100)
            }
          }
        } else if (event === 'SIGNED_OUT') {
          // ログアウト時はすべてのデータをクリア
          set({ 
            user: null, 
            userData: null,
            isAuthenticated: false,
            error: null
          })
        }
        // TOKEN_REFRESHEDでセッションがない場合は何もしない（メール認証待ちの状態を維持）
      })
    } catch (error) {
      console.error('Auth initialization error:', error)
      set({ isLoading: false, isInitialized: true })
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      
      if (error) throw error
      
      // ユーザー情報を取得してからstateを更新
      if (data.user) {
        set({ 
          user: data.user, 
          isAuthenticated: !!data.user,
          isLoading: true // ユーザーデータ取得中はローディング継続
        })
        
        const userDataError = await get().fetchUserData()
        if (userDataError) {
          set({ isLoading: false, error: userDataError })
          return userDataError
        }

        // ログイン回数を更新
        try {
          const token = await getAuthToken()
          if (token) {
            await fetch('/api/auth/login', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            })
          }
        } catch (loginCountError) {
          // ログイン回数の更新に失敗してもログインは成功とする
          console.warn('Login count update failed:', loginCountError)
        }
      }
      
      set({ isLoading: false })
      return null
    } catch (error) {
      const authError = formatAuthError(error)
      set({ isLoading: false, error: authError })
      return authError
    }
  },

  logout: async () => {
    set({ isLoading: true, isLoggingOut: true, error: null })
    
    // 強制完了用のタイマーを設定（5秒後）
    const forceCompleteTimer = setTimeout(() => {
      // セッションストレージとローカルストレージをクリア
      if (typeof window !== 'undefined') {
        sessionStorage.clear();
        localStorage.clear();
      }
      set({ 
        user: null, 
        userData: null,
        isAuthenticated: false,
        isLoading: false,
        isLoggingOut: false,
        error: null
      });
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
    }, 5000);
    
    try {
      // 現在のセッション状態を確認
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        // セッションが既に存在しない場合は、データのみクリア
        set({ 
          user: null, 
          userData: null,
          isAuthenticated: false,
          isLoading: false,
          isLoggingOut: false,
          error: null
        })
        return null
      }
      
      // 確実なログアウト処理
      try {
        const { error } = await supabase.auth.signOut()
        
        if (error) {
          console.error('Supabase signOutエラー:', error)
        }
      } catch (signOutError) {
        console.error('Supabase signOut例外:', signOutError)
      }
      
      // 追加のセッションクリア
      try {
        await supabase.auth.refreshSession()
      } catch {
        // 想定内のエラー
      }
      
      // すべての認証関連データをクリア
      set({ 
        user: null, 
        userData: null,
        isAuthenticated: false,
        isLoading: false,
        isLoggingOut: false,
        error: null
      })
      
      // セッションストレージとローカルストレージをクリア
      if (typeof window !== 'undefined') {
        sessionStorage.clear();
        localStorage.clear();
      }
      
      // ログアウト完了後、即座にリダイレクトを実行
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
      
      // 強制完了タイマーをクリア
      clearTimeout(forceCompleteTimer);
      return null
    } catch (error) {
      // 強制完了タイマーをクリア
      clearTimeout(forceCompleteTimer);
      console.error('ログアウト処理エラー:', error)
      
      // エラーが発生しても、ローカルの認証状態はクリアする
      set({ 
        user: null, 
        userData: null,
        isAuthenticated: false,
        isLoading: false,
        isLoggingOut: false,
        error: null
      })
      
      // エラーが発生してもストレージをクリアしてリダイレクト
      if (typeof window !== 'undefined') {
        sessionStorage.clear();
        localStorage.clear();
        window.location.href = '/auth/login';
      }
      
      return null
    } finally {
      // 強制完了タイマーをクリア
      clearTimeout(forceCompleteTimer);
    }
  },

  signup: async (email: string, password: string, displayId?: string) => {
    set({ isLoading: true, error: null })
    try {
      // 環境に応じてリダイレクトURLを設定
      let redirectUrl;
      
      if (process.env.NEXT_PUBLIC_SITE_URL) {
        redirectUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/verify`;
      } else if (typeof window !== 'undefined') {
        // 開発環境では現在のオリジンを使用
        redirectUrl = `${window.location.origin}/auth/verify`;
      } else {
        // フォールバック
        redirectUrl = 'https://fullsq.gg/auth/verify';
      }
      
      console.log('🔗 メール認証リダイレクトURL:', redirectUrl);
      console.log('🔗 現在の環境:', process.env.NODE_ENV);
      console.log('🔗 NEXT_PUBLIC_SITE_URL:', process.env.NEXT_PUBLIC_SITE_URL);
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            displayID: displayId,
            name: email.split('@')[0], // 一時的な名前
          },
          emailRedirectTo: redirectUrl,
        }
      })
      
      if (error) throw error
      
      // メール認証が必要な場合
      if (data.user && !data.session) {
        set({ 
          user: null, 
          isAuthenticated: false,
          isLoading: false 
        })
        
        // メールアドレスを保存（再送信用）
        if (typeof window !== 'undefined') {
          localStorage.setItem('pendingEmail', email);
        }
        
        return null // メール認証待ち
      }
      
      // メール認証が不要で即座にログインされる場合
      if (data.user && data.session) {
        set({ 
          user: data.user, 
          isAuthenticated: true,
          isLoading: false 
        })
        
        // ユーザー情報を取得
        await get().fetchUserData()
      }
      
      return null
    } catch (error) {
      const authError = formatAuthError(error)
      set({ isLoading: false, error: authError })
      return authError
    }
  },

  fetchUserData: async () => {
    const { user } = get()
    console.log('📊 fetchUserData called with user:', user?.email, user?.id);
    
    if (!user) {
      console.log('❌ No user found, returning null');
      return null;
    }

    try {
      const token = await getAuthToken()
      if (!token) {
        console.log('❌ No auth token found');
        const authError = { message: '認証トークンが取得できません' }
        set({ error: authError })
        return authError
      }

      console.log('🔍 Fetching user profile from API...');
      // まずユーザー情報を取得
      const response = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      console.log('📡 Profile API response status:', response.status);

      if (response.ok) {
        const data = await response.json()
        console.log('✅ User profile fetched successfully:', data.user?.email);
        set({ userData: data.user })
        return null
      } else if (response.status === 404) {
        console.log('⚠️ User profile not found (404), checking email confirmation...');
        // メール認証が完了しているかチェック
        if (!user.email_confirmed_at) {
          console.log('❌ Email not confirmed yet');
          const authError = { message: 'メール認証が完了していません' }
          set({ error: authError })
          return authError
        }
        
        console.log('📝 Creating new user profile...');
        // メール認証完了後にのみユーザー情報を作成
        const createResponse = await fetch('/api/user/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            displayID: user.user_metadata?.displayID || `user${user.id.substring(0, 8)}`,
            name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
          }),
        })

        if (createResponse.ok) {
          const createData = await createResponse.json()
          console.log('✅ User profile created successfully:', createData.user?.email);
          set({ userData: createData.user })
          return null
        } else {
          console.log('❌ User profile creation failed');
          const authError = { message: 'ユーザー情報の作成に失敗しました' }
          set({ error: authError })
          return authError
        }
      } else {
        console.log('❌ Profile API error:', response.status);
        const authError = { message: 'ユーザー情報の取得に失敗しました' }
        set({ error: authError })
        return authError
      }
    } catch (error) {
      console.error('❌ fetchUserData error:', error);
      const authError = formatAuthError(error)
      set({ error: authError })
      return authError
    }
  },

  updateProfile: async (data: { name: string; bio?: string; devices?: string[]; avatarUrl?: string; bannerUrl?: string; clipUrl?: string }) => {
    const { user } = get()
    if (!user) {
      const authError = { message: 'User not authenticated' }
      set({ error: authError })
      return authError
    }

    try {
      const token = await getAuthToken()
      if (!token) {
        const authError = { message: '認証トークンが取得できません' }
        set({ error: authError })
        return authError
      }

      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      })

      if (response.ok) {
        const result = await response.json()
        set({ userData: result.user })
        return null
      } else {
        const errorData = await response.json()
        const authError = { message: errorData.error || 'プロフィールの更新に失敗しました' }
        set({ error: authError })
        return authError
      }
    } catch (error) {
      const authError = formatAuthError(error)
      set({ error: authError })
      return authError
    }
  },

  clearError: () => {
    set({ error: null })
  },
}))