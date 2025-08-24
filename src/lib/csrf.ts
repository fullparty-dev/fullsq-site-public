// フロントエンド用CSRF保護ヘルパー
import { useState } from 'react';

interface CSRFTokenResponse {
  csrfToken: string
  sessionId: string
  expiresIn: number
}

class CSRFManager {
  private token: string | null = null
  private sessionId: string | null = null
  private expiresAt: number | null = null

  /**
   * CSRFトークンを取得（キャッシュまたはサーバーから）
   */
  async getToken(): Promise<string> {
    // 既存のトークンが有効な場合はそれを返す
    if (this.token && this.expiresAt && Date.now() < this.expiresAt) {
      return this.token
    }

    // 新しいトークンをサーバーから取得
    try {
      const response = await fetch('/api/csrf/token', {
        method: 'GET',
        credentials: 'include', // クッキーを含める
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`CSRF token fetch failed: ${response.status}`)
      }

      const data: CSRFTokenResponse = await response.json()
      
      // トークン情報をキャッシュ
      this.token = data.csrfToken
      this.sessionId = data.sessionId
      this.expiresAt = Date.now() + data.expiresIn - 60000 // 1分前に期限切れとして扱う



      return this.token

    } catch (error) {
      console.error('❌ Failed to get CSRF token:', error)
      throw error
    }
  }

  /**
   * CSRFトークンをクリア
   */
  clearToken(): void {
    this.token = null
    this.sessionId = null
    this.expiresAt = null
  }

  /**
   * APIリクエスト用のヘッダーを取得
   */
  async getHeaders(): Promise<Record<string, string>> {
    const token = await this.getToken()
    
    const headers: Record<string, string> = {
      'x-csrf-token': token,
      'Content-Type': 'application/json'
    }

    if (this.sessionId) {
      headers['x-session-id'] = this.sessionId
    }

    return headers
  }

  /**
   * 保護されたAPIリクエストを実行
   */
  async protectedFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const headers = await this.getHeaders()
    
    const requestOptions: RequestInit = {
      ...options,
      credentials: 'include',
      headers: {
        ...headers,
        ...options.headers
      }
    }

    try {
      const response = await fetch(url, requestOptions)

      // CSRFエラーの場合はトークンをクリアして再試行
      if (response.status === 403) {
        const errorData = await response.json().catch(() => ({}))
        if (errorData.code === 'CSRF_TOKEN_INVALID' || errorData.code === 'CSRF_TOKEN_MISSING') {
          console.warn('🔄 CSRF token invalid, retrying with new token')
          this.clearToken()
          
          // 新しいトークンで再試行
          const newHeaders = await this.getHeaders()
          const retryOptions: RequestInit = {
            ...options,
            credentials: 'include',
            headers: {
              ...newHeaders,
              ...options.headers
            }
          }
          
          return fetch(url, retryOptions)
        }
      }

      return response

    } catch (error) {
      console.error('❌ Protected fetch error:', error)
      throw error
    }
  }
}

// グローバルインスタンス
export const csrfManager = new CSRFManager()

// ===========================================
// React用フック（将来の拡張用）
// ===========================================

export interface UseCSRFReturn {
  getToken: () => Promise<string>
  protectedFetch: (url: string, options?: RequestInit) => Promise<Response>
  isLoading: boolean
}

// React用フック（状態管理付き）
export function useCSRF(): UseCSRFReturn {
  const [isLoading, setIsLoading] = useState(false);
  
  const getToken = async () => {
    setIsLoading(true);
    try {
      return await csrfManager.getToken();
    } finally {
      setIsLoading(false);
    }
  };
  
  const protectedFetch = async (url: string, options?: RequestInit) => {
    setIsLoading(true);
    try {
      return await csrfManager.protectedFetch(url, options);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    getToken,
    protectedFetch,
    isLoading
  }
}

// ===========================================
// ユーティリティ関数
// ===========================================

/**
 * 通常のfetchをCSRF保護付きに変換
 */
export async function protectedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return csrfManager.protectedFetch(url, options)
}

/**
 * CSRFトークンを手動で取得
 */
export async function getCSRFToken(): Promise<string> {
  return csrfManager.getToken()
}

/**
 * CSRFトークンをクリア（ログアウト時など）
 */
export function clearCSRFToken(): void {
  csrfManager.clearToken()
}

export default csrfManager
