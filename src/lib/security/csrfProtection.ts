import { NextRequest, NextResponse } from 'next/server'
import { randomBytes, createHash } from 'crypto'

// ===========================================
// CSRF設定
// ===========================================

const CSRF_CONFIG = {
  tokenLength: 32,
  cookieName: 'csrf-token',
  headerName: 'x-csrf-token',
  tokenLifetime: 24 * 60 * 60 * 1000, // 24時間
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  httpOnly: false, // クライアントサイドからアクセス可能にする
}

// ===========================================
// CSRFトークン生成と検証
// ===========================================

export class CSRFProtection {
  
  /**
   * CSRFトークンを生成
   */
  static generateToken(): string {
    return randomBytes(CSRF_CONFIG.tokenLength).toString('hex')
  }

  /**
   * トークンのハッシュを生成（サーバー側保存用）
   */
  static hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
  }

  /**
   * CSRFトークンを検証
   */
  static verifyToken(providedToken: string, storedTokenHash: string): boolean {
    if (!providedToken || !storedTokenHash) {
      return false
    }

    const providedTokenHash = this.hashToken(providedToken)
    return providedTokenHash === storedTokenHash
  }

  /**
   * リクエストからCSRFトークンを取得
   */
  static getTokenFromRequest(request: NextRequest): string | null {
    // ヘッダーから取得を試行
    const headerToken = request.headers.get(CSRF_CONFIG.headerName)
    if (headerToken) {
      return headerToken
    }

    // クッキーから取得を試行
    const cookieToken = request.cookies.get(CSRF_CONFIG.cookieName)?.value
    if (cookieToken) {
      return cookieToken
    }

    return null
  }

  /**
   * CSRFトークンをクッキーに設定
   */
  static setTokenCookie(response: NextResponse, token: string): NextResponse {
    const expires = new Date(Date.now() + CSRF_CONFIG.tokenLifetime)
    
    response.cookies.set(CSRF_CONFIG.cookieName, token, {
      expires,
      sameSite: CSRF_CONFIG.sameSite,
      secure: CSRF_CONFIG.secure,
      httpOnly: CSRF_CONFIG.httpOnly,
      path: '/'
    })

    return response
  }

  /**
   * CSRFトークンをクリア
   */
  static clearTokenCookie(response: NextResponse): NextResponse {
    response.cookies.delete(CSRF_CONFIG.cookieName)
    return response
  }
}

// ===========================================
// セッションベースCSRF管理（メモリ）
// ===========================================

interface CSRFSession {
  tokenHash: string
  created: number
  userId?: string
  ip: string
}

class CSRFSessionManager {
  private sessions = new Map<string, CSRFSession>()

  /**
   * 新しいCSRFセッションを作成
   */
  createSession(sessionId: string, ip: string, userId?: string): string {
    const token = CSRFProtection.generateToken()
    const tokenHash = CSRFProtection.hashToken(token)

    this.sessions.set(sessionId, {
      tokenHash,
      created: Date.now(),
      userId,
      ip
    })

    // 古いセッションをクリーンアップ
    this.cleanupExpiredSessions()

    return token
  }

  /**
   * CSRFトークンを検証
   */
  verifySession(sessionId: string, token: string, ip: string): boolean {
    const session = this.sessions.get(sessionId)
    
    if (!session) {
      console.warn('🚨 CSRF: Session not found', { sessionId, ip })
      return false
    }

    // セッションの有効期限チェック
    if (Date.now() - session.created > CSRF_CONFIG.tokenLifetime) {
      console.warn('🚨 CSRF: Session expired', { sessionId, ip })
      this.sessions.delete(sessionId)
      return false
    }

    // IPアドレスの一致チェック（追加セキュリティ）
    if (session.ip !== ip) {
      console.warn('🚨 CSRF: IP mismatch', { 
        sessionId, 
        sessionIP: session.ip, 
        requestIP: ip 
      })
      return false
    }

    // トークン検証
    const isValid = CSRFProtection.verifyToken(token, session.tokenHash)
    
    if (!isValid) {
      console.warn('🚨 CSRF: Token verification failed', { sessionId, ip })
    }

    return isValid
  }

  /**
   * セッションを削除
   */
  removeSession(sessionId: string): void {
    this.sessions.delete(sessionId)
  }

  /**
   * 期限切れセッションをクリーンアップ
   */
  private cleanupExpiredSessions(): void {
    const now = Date.now()
    for (const [sessionId, session] of this.sessions.entries()) {
      if (now - session.created > CSRF_CONFIG.tokenLifetime) {
        this.sessions.delete(sessionId)
      }
    }
  }

  /**
   * 統計情報を取得
   */
  getStats() {
    return {
      activeSessions: this.sessions.size,
      config: CSRF_CONFIG
    }
  }
}

// グローバルインスタンス
export const csrfSessionManager = new CSRFSessionManager()

// ===========================================
// CSRF保護ミドルウェア関数
// ===========================================

export function createCSRFMiddleware(exemptPaths: string[] = []) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    const url = new URL(request.url)
    const path = url.pathname

    // 除外パスのチェック
    const isExempt = exemptPaths.some(exemptPath => 
      path.startsWith(exemptPath)
    )

    if (isExempt) {
      return null // ミドルウェアをスキップ
    }

    // GETリクエストはCSRF保護対象外（読み取り専用）
    if (request.method === 'GET' || request.method === 'HEAD') {
      return null
    }

    // CSRFトークンの検証
    const clientIP = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown'
    
    const sessionId = request.headers.get('x-session-id') || 
                     request.cookies.get('session-id')?.value ||
                     clientIP // フォールバック

    const providedToken = CSRFProtection.getTokenFromRequest(request)

    if (!providedToken) {
      console.warn('🚨 CSRF: No token provided', { path, ip: clientIP })
      return new NextResponse(
        JSON.stringify({
          error: 'CSRF token required',
          message: 'CSRFトークンが必要です',
          code: 'CSRF_TOKEN_MISSING'
        }),
        {
          status: 403,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      )
    }

    if (!csrfSessionManager.verifySession(sessionId, providedToken, clientIP)) {
      console.warn('🚨 CSRF: Token verification failed', { 
        path, 
        ip: clientIP, 
        sessionId 
      })
      return new NextResponse(
        JSON.stringify({
          error: 'CSRF token invalid',
          message: 'CSRFトークンが無効です',
          code: 'CSRF_TOKEN_INVALID'
        }),
        {
          status: 403,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      )
    }

    return null // 検証成功、リクエスト継続
  }
}

// ===========================================
// CSRFトークン取得API用ヘルパー
// ===========================================

export function createCSRFTokenResponse(request: NextRequest): NextResponse {
  const clientIP = request.headers.get('x-forwarded-for') || 
                  request.headers.get('x-real-ip') || 
                  'unknown'
  
  const sessionId = request.headers.get('x-session-id') || 
                   request.cookies.get('session-id')?.value ||
                   clientIP

  const token = csrfSessionManager.createSession(sessionId, clientIP)

  const response = NextResponse.json({
    csrfToken: token,
    sessionId,
    expiresIn: CSRF_CONFIG.tokenLifetime
  })

  // クッキーにもトークンを設定
  CSRFProtection.setTokenCookie(response, token)

  return response
}

export default CSRFProtection
