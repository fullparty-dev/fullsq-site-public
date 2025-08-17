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

      // 認証状態の変更を監視
      supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          // メール認証完了後のサインイン
          set({ 
            user: session.user, 
            isAuthenticated: true,
            error: null,
            isLoading: true
          })
          await get().fetchUserData()
          
          // ログイン回数を更新
          try {
            const token = await getAuthToken()
            if (token) {
              console.log('🔄 SIGNED_IN時のログイン回数を更新中...')
              const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              })
              
              if (response.ok) {
                const result = await response.json()
                console.log('✅ SIGNED_IN時のログイン回数更新成功:', result)
              } else {
                console.error('❌ SIGNED_IN時のログイン回数更新失敗:', response.status, await response.text())
              }
            } else {
              console.warn('⚠️ SIGNED_IN時: 認証トークンが取得できません')
            }
          } catch (loginCountError) {
            // ログイン回数の更新に失敗してもログインは成功とする
            console.error('❌ SIGNED_IN時のログイン回数更新エラー:', loginCountError)
          }
          
          set({ isLoading: false })
          
          // メール認証完了時の自動リダイレクト
          if (typeof window !== 'undefined') {
            // 現在のページが認証ページ以外の場合、ホームにリダイレクト
            const currentPath = window.location.pathname
            if (!currentPath.includes('/auth/verify') && !currentPath.includes('/home')) {
              window.location.href = '/home'
            }
          }
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          // トークン更新時（メール認証完了後）
          set({ 
            user: session.user, 
            isAuthenticated: true,
            error: null,
            isLoading: true
          })
          await get().fetchUserData()
          
          // ログイン回数を更新
          try {
            const token = await getAuthToken()
            if (token) {
              console.log('🔄 TOKEN_REFRESHED時のログイン回数を更新中...')
              const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              })
              
              if (response.ok) {
                const result = await response.json()
                console.log('✅ TOKEN_REFRESHED時のログイン回数更新成功:', result)
              } else {
                console.error('❌ TOKEN_REFRESHED時のログイン回数更新失敗:', response.status, await response.text())
              }
            } else {
              console.warn('⚠️ TOKEN_REFRESHED時: 認証トークンが取得できません')
            }
          } catch (loginCountError) {
            // ログイン回数の更新に失敗してもログインは成功とする
            console.error('❌ TOKEN_REFRESHED時のログイン回数更新エラー:', loginCountError)
          }
          
          set({ isLoading: false })
          
          // メール認証完了時の自動リダイレクト
          if (typeof window !== 'undefined') {
            // 現在のページが認証ページ以外の場合、ホームにリダイレクト
            const currentPath = window.location.pathname
            if (!currentPath.includes('/auth/verify') && !currentPath.includes('/home')) {
              window.location.href = '/home'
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
            console.log('🔄 ログイン回数を更新中...')
            const response = await fetch('/api/auth/login', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            })
            
            if (response.ok) {
              const result = await response.json()
              console.log('✅ ログイン回数更新成功:', result)
            } else {
              console.error('❌ ログイン回数更新失敗:', response.status, await response.text())
            }
          } else {
            console.warn('⚠️ 認証トークンが取得できません')
          }
        } catch (loginCountError) {
          // ログイン回数の更新に失敗してもログインは成功とする
          console.error('❌ ログイン回数更新エラー:', loginCountError)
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
    if (!user) return null

    try {
      const token = await getAuthToken()
      if (!token) {
        const authError = { message: '認証トークンが取得できません' }
        set({ error: authError })
        return authError
      }

      // まずユーザー情報を取得
      const response = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        set({ userData: data.user })
        return null
      } else if (response.status === 404) {
        // メール認証が完了しているかチェック
        if (!user.email_confirmed_at) {
          const authError = { message: 'メール認証が完了していません' }
          set({ error: authError })
          return authError
        }
        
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
          set({ userData: createData.user })
          return null
        } else {
          const authError = { message: 'ユーザー情報の作成に失敗しました' }
          set({ error: authError })
          return authError
        }
      } else {
        const authError = { message: 'ユーザー情報の取得に失敗しました' }
        set({ error: authError })
        return authError
      }
    } catch (error) {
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