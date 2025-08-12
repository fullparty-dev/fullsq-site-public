// シンプルなメモリベースレート制限（本番ではRedisを推奨）
interface RateLimitData {
  count: number
  resetTime: number
}

class MemoryRateLimiter {
  private store = new Map<string, RateLimitData>()

  /**
   * レート制限チェック
   * @param identifier - 識別子（通常はIPアドレス）
   * @param limit - 制限回数
   * @param windowMs - 時間窓（ミリ秒）
   * @returns { allowed: boolean, remaining: number, resetTime: number }
   */
  check(identifier: string, limit: number, windowMs: number) {
    const now = Date.now()
    const resetTime = now + windowMs

    // 既存データを取得または初期化
    let data = this.store.get(identifier)

    // データが存在しない、または期限切れの場合は初期化
    if (!data || now > data.resetTime) {
      data = { count: 1, resetTime }
      this.store.set(identifier, data)
      return {
        allowed: true,
        remaining: limit - 1,
        resetTime
      }
    }

    // カウントを増やす
    data.count++

    // 制限を超えているかチェック
    if (data.count > limit) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: data.resetTime
      }
    }

    return {
      allowed: true,
      remaining: limit - data.count,
      resetTime: data.resetTime
    }
  }

  /**
   * 古いエントリを定期的にクリーンアップ
   */
  cleanup() {
    const now = Date.now()
    for (const [key, data] of this.store.entries()) {
      if (now > data.resetTime) {
        this.store.delete(key)
      }
    }
  }
}

// グローバルインスタンス
const rateLimiter = new MemoryRateLimiter()

// 定期クリーンアップ（5分間隔）
if (typeof window === 'undefined') { // サーバーサイドのみ
  setInterval(() => {
    rateLimiter.cleanup()
  }, 5 * 60 * 1000)
}

export default rateLimiter

// ===========================================
// レート制限設定
// ===========================================

export const RATE_LIMITS = {
  // 一般API（10分間に100リクエスト）
  general: {
    limit: 100,
    windowMs: 10 * 60 * 1000
  },
  // 認証API（5分間に10リクエスト）
  auth: {
    limit: 10,
    windowMs: 5 * 60 * 1000
  },
  // ユーザー作成（1時間に5リクエスト）
  userCreation: {
    limit: 5,
    windowMs: 60 * 60 * 1000
  },
  // アップロード（1分間に5リクエスト）
  upload: {
    limit: 5,
    windowMs: 60 * 1000
  }
}

/**
 * IPアドレスを取得するヘルパー関数
 */
export function getClientIP(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  const remoteAddr = request.headers.get('remote-addr')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  return realIP || remoteAddr || 'unknown'
}
