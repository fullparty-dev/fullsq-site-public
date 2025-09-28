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
  clearAuth: () => Promise<void>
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
        // プライベートブラウジングモードが検出されました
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
        console.error('セッション取得エラー:', error)
        
        // リフレッシュトークンエラーの場合は認証状態をクリア
        if (error.message?.includes('Refresh Token') || error.message?.includes('Invalid Refresh Token')) {
          console.log('リフレッシュトークンエラーを検出、認証状態をクリアします')
          await get().clearAuth()
          return
        }
        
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
        // リフレッシュトークンエラーの処理
        if (event === 'SIGNED_OUT' && !session) {
          console.log('認証状態が変更されました:', event)
          set({
            user: null,
            userData: null,
            isAuthenticated: false,
            error: null
          })
          return
        }
        
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session?.user) {
          // 既に同じユーザーでログイン済みの場合は処理をスキップ
          const currentUser = get().user;
          
          // USER_UPDATEDイベントの場合は常に処理を実行
          if (currentUser?.id === session.user.id && get().isAuthenticated && event !== 'USER_UPDATED') {
            return;
          }
          
          set({ 
            user: session.user, 
            isAuthenticated: true,
            error: null,
            isLoading: true
          })
          
          try {
            await get().fetchUserData()
            
            // USER_UPDATEDイベントの場合は追加でユーザー情報を更新
            if (event === 'USER_UPDATED') {
              // 少し遅延させてから再度ユーザー情報を取得
              setTimeout(async () => {
                await get().fetchUserData();
              }, 1000);
            }
            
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
            

          } catch (error) {
            console.error('認証状態変更処理中にエラー:', error)
            
            // リフレッシュトークンエラーの場合は認証状態をクリア
            if (error instanceof Error && (
              error.message?.includes('Refresh Token') || 
              error.message?.includes('Invalid Refresh Token')
            )) {
              console.log('認証状態変更中にリフレッシュトークンエラーを検出、認証状態をクリアします')
              await get().clearAuth()
              return
            }
          } finally {
            set({ isLoading: false })
          }
          
          // メール認証完了時の自動リダイレクト（重複を防ぐ）
          if (typeof window !== 'undefined' && event === 'SIGNED_IN') {
            const currentPath = window.location.pathname
            if (!currentPath.includes('/auth/verify') && !currentPath.includes('/home')) {
              // 即座にリダイレクトせず、少し遅延させる
              setTimeout(() => {
                window.location.href = '/home/participating'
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
    } catch {
      set({ isLoading: false, isInitialized: true })
    }
  },

  login: async (emailOrId: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      // メール形式かどうかを判定
      const isEmail = emailOrId.includes('@') && emailOrId.includes('.')
      let email = emailOrId
      
      // IDの場合は、displayIDでユーザーを検索してメールアドレスを取得
      if (!isEmail) {
        console.log('Searching for user with displayId:', emailOrId);
        try {
          const response = await fetch('/api/auth/get-email-by-id', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ displayId: emailOrId }),
          })
          
          console.log('API response status:', response.status);
          
          if (response.ok) {
            const data = await response.json()
            console.log('Found email:', data.email);
            email = data.email
          } else {
            const errorData = await response.json()
            console.log('API error:', errorData);
            
            // ネットワーク接続エラーの特別処理
            if (errorData.type === 'network_connection_error') {
              const authError = {
                message: errorData.error || 'ネットワーク接続に問題があります。WiFi環境を確認するか、モバイル回線でお試しください。',
                code: 'network_connection_error',
                hint: errorData.hint
              }
              set({ isLoading: false, error: authError })
              return authError
            }
            
            const authError = { message: '指定されたIDが見つかりません' }
            set({ isLoading: false, error: authError })
            return authError
          }
        } catch (error) {
          console.error('Error fetching user by displayId:', error);
          const authError = { message: 'IDの検索中にエラーが発生しました' }
          set({ isLoading: false, error: authError })
          return authError
        }
      }
      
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
        } catch {
          // ログイン回数の更新に失敗してもログインは成功とする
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
          // Supabase signOut error
        }
      } catch {
        // Supabase signOut exception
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
    } catch {
      // 強制完了タイマーをクリア
      clearTimeout(forceCompleteTimer);
      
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
      
      // デバッグ用ログ
      console.log('Email redirect URL:', redirectUrl);
      

      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            displayID: displayId,
            name: displayId || email.split('@')[0], // displayIdを優先、フォールバックとしてメールアドレスの前半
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
    
    if (!user) {
      return null;
    }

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
          const errorData = await createResponse.json()
          let errorMessage = 'ユーザー情報の作成に失敗しました'
          
          // 重複エラーの場合は具体的なメッセージを表示
          if (createResponse.status === 409 && errorData.message) {
            errorMessage = errorData.message
          }
          
          const authError = { message: errorMessage }
          set({ error: authError })
          return authError
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        
        // BAN状態のユーザーの場合
        if (response.status === 403 && errorData.error === 'Account is banned') {
          // 認証状態は維持しつつ、BAN状態のページにリダイレクト
          set({ 
            isLoading: false,
            isInitialized: true,
            error: null
          })
          
          // BAN状態のページにリダイレクト
          const banStatus = errorData.accountStatus || 'banned'
          const banMessage = errorData.message || ''
          const banReason = errorData.reason || ''
          const redirectUrl = `/banned?status=${banStatus}&message=${encodeURIComponent(banMessage)}&reason=${encodeURIComponent(banReason)}`
          
          if (typeof window !== 'undefined') {
            window.location.href = redirectUrl
          }
          return null
        }

        // ネットワーク接続エラーの特別処理
        if (errorData.type === 'network_connection_error') {
          const authError = {
            message: errorData.error || 'ネットワーク接続に問題があります。WiFi環境を確認するか、モバイル回線でお試しください。',
            code: 'network_connection_error',
            hint: errorData.hint
          }
          set({ error: authError })
          return authError
        }

        const errorMessage = 'ユーザー情報の取得に失敗しました'
        const authError = { message: errorMessage }
        set({ error: authError })
        return authError
      }
    } catch (error) {
      console.error('fetchUserData中にエラー:', error)
      
      // リフレッシュトークンエラーの場合は認証状態をクリア
      if (error instanceof Error && (
        error.message?.includes('Refresh Token') || 
        error.message?.includes('Invalid Refresh Token')
      )) {
        console.log('fetchUserData中にリフレッシュトークンエラーを検出、認証状態をクリアします')
        await get().clearAuth()
        return null
      }
      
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

  // 認証状態を完全にクリア（リフレッシュトークン問題の解決用）
  clearAuth: async () => {
    try {
      // Supabaseセッションをサインアウト
      await supabase.auth.signOut()
      
      // ローカルストレージとセッションストレージをクリア
      if (typeof window !== 'undefined') {
        // Supabase関連のキーをクリア
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('sb-')) {
            localStorage.removeItem(key)
          }
        })
        Object.keys(sessionStorage).forEach(key => {
          if (key.startsWith('sb-')) {
            sessionStorage.removeItem(key)
          }
        })
      }
      
      // ストア状態をリセット
      set({
        user: null,
        userData: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: false,
        isLoggingOut: false,
        error: null
      })
      
      console.log('認証状態を完全にクリアしました')
    } catch (error) {
      console.error('認証クリア中にエラーが発生しました:', error)
    }
  },
}))