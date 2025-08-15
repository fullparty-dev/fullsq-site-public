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
import { useFocusStore } from './focusStore'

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
        console.log('Auth state changed:', event, session?.user?.id)
        
        if (event === 'SIGNED_IN' && session?.user) {
          // メール認証完了後のサインイン
          console.log('メール認証完了（サインイン）:', session.user.id)
          set({ 
            user: session.user, 
            isAuthenticated: true,
            error: null,
            isLoading: true
          })
          await get().fetchUserData()
          set({ isLoading: false })
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          // トークン更新時（メール認証完了後）
          console.log('トークン更新:', session.user.id)
          set({ 
            user: session.user, 
            isAuthenticated: true,
            error: null,
            isLoading: true
          })
          await get().fetchUserData()
          set({ isLoading: false })
        } else if (event === 'SIGNED_OUT') {
          // ログアウト時はすべてのデータをクリア
          console.log('認証状態変更: データをクリア', event)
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
    
    // フォーカスイベントを無効化
    useFocusStore.getState().disable();
    
    try {
      console.log('ログアウト開始...')
      
      // 現在のセッション状態を確認
      const { data: { session } } = await supabase.auth.getSession()
      console.log('現在のセッション状態:', { hasSession: !!session })
      
      if (!session) {
        console.log('セッションが既に存在しないため、データのみクリア')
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
      
      const { error } = await supabase.auth.signOut()
      console.log('Supabase signOut結果:', { error })
      
      if (error) {
        console.error('Supabase signOutエラー:', error)
        // エラーが発生しても、ローカルの認証状態はクリアする
        console.log('エラーが発生したが、ローカルデータをクリア')
      }
      
      console.log('ログアウト成功、データをクリア中...')
      
      // すべての認証関連データをクリア
      set({ 
        user: null, 
        userData: null,
        isAuthenticated: false,
        isLoading: false,
        isLoggingOut: false,
        error: null
      })
      
      console.log('ログアウト完了')
      return null
    } catch (error) {
      console.error('ログアウト処理エラー:', error)
      console.error('エラーの詳細:', {
        name: (error as Error)?.name,
        message: (error as Error)?.message,
        stack: (error as Error)?.stack,
        toString: (error as Error)?.toString()
      })
      
      // エラーが発生しても、ローカルの認証状態はクリアする
      console.log('エラーが発生したが、ローカルデータをクリア')
      set({ 
        user: null, 
        userData: null,
        isAuthenticated: false,
        isLoading: false,
        isLoggingOut: false,
        error: null
      })
      
      return null
    } finally {
      // ログアウト処理完了後、フォーカスイベントを再有効化
      useFocusStore.getState().enable();
    }
  },

  signup: async (email: string, password: string, displayId?: string) => {
    set({ isLoading: true, error: null })
    try {
      // 環境に応じてリダイレクトURLを設定
      let redirectUrl: string;
      
      // 強制的に本番環境のURLを使用（デバッグ用）
      if (typeof window !== 'undefined' && window.location.hostname === 'fullsq.gg') {
        redirectUrl = 'https://fullsq.gg/auth/verify';
      } else if (process.env.NEXT_PUBLIC_SITE_URL) {
        redirectUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/auth/verify`;
      } else if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
        // 本番環境の場合は固定URLを使用
        redirectUrl = 'https://fullsq.gg/auth/verify';
      } else {
        // 開発環境の場合は現在のオリジンを使用
        redirectUrl = `${window.location.origin}/auth/verify`;
      }
      
      // デバッグ用ログ（本番環境では削除予定）
      console.log('🔧 メール認証リダイレクトURL設定:', {
        NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
        NODE_ENV: process.env.NODE_ENV,
        hostname: typeof window !== 'undefined' ? window.location.hostname : 'undefined',
        windowLocationOrigin: typeof window !== 'undefined' ? window.location.origin : 'undefined',
        finalRedirectUrl: redirectUrl,
        isLocalhost: typeof window !== 'undefined' ? window.location.hostname === 'localhost' : 'undefined',
        fullUrl: typeof window !== 'undefined' ? window.location.href : 'undefined'
      });
      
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
        // ユーザー情報が存在しない場合、新規作成を試行
        // ユーザー情報が見つからない場合、新規作成を試行
        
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

  updateProfile: async (data: { name: string; bio?: string; devices?: string[] }) => {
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