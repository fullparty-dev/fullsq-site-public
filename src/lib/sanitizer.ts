import { z } from 'zod'

// ===========================================
// 簡素化されたサニタイザー
// ===========================================

export interface SanitizeOptions {
  maxLength?: number
  allowHTML?: boolean
  normalizeWhitespace?: boolean
  preserveNewlines?: boolean
}

const DEFAULT_OPTIONS: SanitizeOptions = {
  maxLength: 1000,
  allowHTML: false,
  normalizeWhitespace: true,
  preserveNewlines: false
}

// 基本的な危険パターン（最小限）
const DANGEROUS_PATTERNS = [
  /<script[^>]*>.*?<\/script>/gi,
  /<iframe[^>]*>.*?<\/iframe>/gi,
  /javascript:/gi,
  /vbscript:/gi,
  /on\w+\s*=/gi
]

export class Sanitizer {
  /**
   * 基本的なテキストサニタイゼーション
   */
  static sanitizeText(input: string, options: SanitizeOptions = {}): string {
    const opts = { ...DEFAULT_OPTIONS, ...options }
    let sanitized = input

    // 1. 基本的な正規化
    sanitized = sanitized.normalize('NFKC')
    if (opts.preserveNewlines) {
      sanitized = sanitized.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
    } else {
      sanitized = sanitized.replace(/[\x00-\x1F\x7F-\x9F]/g, '') // 制御文字除去
    }

    // 2. 危険なパターンの除去
    for (const pattern of DANGEROUS_PATTERNS) {
      sanitized = sanitized.replace(pattern, '')
    }

    // 3. HTMLの処理
    if (!opts.allowHTML) {
      sanitized = sanitized.replace(/<[^>]*>/g, '')
    }

    // 4. 空白の正規化
    if (opts.normalizeWhitespace) {
      sanitized = sanitized.replace(/\s+/g, ' ')
    }

    // 5. 長さ制限
    if (opts.maxLength && sanitized.length > opts.maxLength) {
      sanitized = sanitized.substring(0, opts.maxLength)
    }

    return sanitized.trim()
  }

  /**
   * ユーザー名のサニタイゼーション
   */
  static sanitizeUserName(name: string): string {
    return this.sanitizeText(name, {
      maxLength: 50,
      normalizeWhitespace: true
    })
  }

  /**
   * 表示IDのサニタイゼーション
   */
  static sanitizeDisplayId(displayId: string): string {
    let sanitized = displayId.toLowerCase().trim()
    
    // 英数字とアンダースコア、ハイフンのみ許可
    sanitized = sanitized.replace(/[^a-z0-9_-]/g, '')
    
    // 連続する特殊文字を単一に
    sanitized = sanitized.replace(/[-_]{2,}/g, '_')
    
    // 先頭末尾の特殊文字を除去
    sanitized = sanitized.replace(/^[-_]+|[-_]+$/g, '')
    
    return sanitized.substring(0, 20)
  }

  /**
   * バイオグラフィのサニタイゼーション
   */
  static sanitizeBio(bio: string): string {
    const sanitized = this.sanitizeText(bio, {
      maxLength: 150,
      normalizeWhitespace: false,
      preserveNewlines: true
    })
    const normalized = sanitized.replace(/\r\n/g, '\n')
    const lines = normalized.split('\n').slice(0, 4)
    const result = lines.join('\n')
    return result.length > 150 ? result.slice(0, 150) : result
  }

  /**
   * ゲーム内IDのサニタイゼーション
   */
  static sanitizeGameId(gameId: string): string {
    return this.sanitizeText(gameId, {
      maxLength: 50,
      normalizeWhitespace: true
    })
  }

  /**
   * メッセージコンテンツのサニタイゼーション
   */
  static sanitizeMessage(message: string): string {
    return this.sanitizeText(message, {
      maxLength: 2000,
      normalizeWhitespace: true
    })
  }

  /**
   * URLのサニタイゼーション
   */
  static sanitizeProfileUrl(url: string): string | null {
    try {
      const urlObj = new URL(url)
      
      // 許可されたプロトコルのみ
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return null
      }

      // 許可するドメイン
      const allowedDomains = [
        'ui-avatars.com',
        'lh3.googleusercontent.com',
        'avatars.githubusercontent.com',
        'supabase.co'
      ]
      
      const hostname = urlObj.hostname.toLowerCase()
      const isAllowed = allowedDomains.some(domain => 
        hostname === domain || hostname.endsWith(`.${domain}`)
      )
      
      if (!isAllowed) {
        return null
      }

      return urlObj.toString()
    } catch {
      return null
    }
  }

  /**
   * 検索クエリのサニタイゼーション
   */
  static sanitizeSearchQuery(query: string): string {
    return this.sanitizeText(query, {
      maxLength: 100,
      normalizeWhitespace: true
    })
  }
}

// ===========================================
// Zodスキーマ（簡素化版）
// ===========================================

export const createSanitizedString = (options: SanitizeOptions = {}) => {
  return z.string().transform((val) => Sanitizer.sanitizeText(val, options))
}

// 特定用途向けのZodスキーマ
export const sanitizedUserName = createSanitizedString({
  maxLength: 50,
  normalizeWhitespace: true
})

export const sanitizedBio = z.string().transform((val) => {
  return Sanitizer.sanitizeBio(val)
})

export const sanitizedMessage = createSanitizedString({
  maxLength: 2000,
  normalizeWhitespace: true
})

export const sanitizedDisplayId = z.string().transform((val) => {
  return Sanitizer.sanitizeDisplayId(val)
})

export const sanitizedGameId = createSanitizedString({
  maxLength: 50,
  normalizeWhitespace: true
})

export const sanitizedUrl = z.string().transform((val) => {
  const sanitized = Sanitizer.sanitizeProfileUrl(val)
  if (!sanitized) {
    throw new Error('Invalid URL')
  }
  return sanitized
}).optional()

// ===========================================
// リクエストボディ全体のサニタイゼーション
// ===========================================

export function sanitizeRequestBody(body: unknown): unknown {
  if (typeof body === 'string') {
    return Sanitizer.sanitizeText(body)
  }
  
  if (Array.isArray(body)) {
    return body.map(item => sanitizeRequestBody(item))
  }
  
  if (body && typeof body === 'object') {
    const sanitizedObj: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(body)) {
      const sanitizedKey = Sanitizer.sanitizeText(key, { maxLength: 100 })
      sanitizedObj[sanitizedKey] = sanitizeRequestBody(value)
    }
    return sanitizedObj
  }
  
  return body
}

export default Sanitizer