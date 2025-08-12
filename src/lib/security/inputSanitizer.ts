import { ContentSanitizer, ContentValidator, SanitizeOptions } from './contentSanitizer'
import { z } from 'zod'

// ===========================================
// 特定フィールド用のサニタイザー
// ===========================================

export class InputSanitizer {
  
  /**
   * ユーザー名のサニタイゼーション
   */
  static sanitizeUserName(name: string): string {
    return ContentSanitizer.sanitizeText(name, {
      allowHTML: false,
      maxLength: 50,
      normalizeWhitespace: true,
      stripNewlines: true,
      blockProfanity: true
    })
  }

  /**
   * 表示IDのサニタイゼーション
   */
  static sanitizeDisplayId(displayId: string): string {
    // 表示IDは特に厳格に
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
    return ContentSanitizer.sanitizeText(bio, {
      allowHTML: false,
      maxLength: 500,
      normalizeWhitespace: true,
      stripNewlines: false,
      blockProfanity: true
    })
  }

  /**
   * ゲーム内IDのサニタイゼーション
   */
  static sanitizeGameId(gameId: string): string {
    return ContentSanitizer.sanitizeText(gameId, {
      allowHTML: false,
      maxLength: 50,
      normalizeWhitespace: true,
      stripNewlines: true,
      blockProfanity: false // ゲーム内IDは不適切な言葉チェック緩和
    })
  }

  /**
   * メッセージコンテンツのサニタイゼーション
   */
  static sanitizeMessage(message: string): string {
    return ContentSanitizer.sanitizeText(message, {
      allowHTML: false,
      maxLength: 2000,
      normalizeWhitespace: true,
      stripNewlines: false,
      blockProfanity: true
    })
  }

  /**
   * URLのサニタイゼーション
   */
  static sanitizeProfileUrl(url: string): string | null {
    // 許可するドメイン（アバター、バナー用）
    const allowedDomains = [
      'ui-avatars.com',
      'lh3.googleusercontent.com',
      'avatars.githubusercontent.com',
      'supabase.co'
    ]
    
    return ContentSanitizer.sanitizeURL(url, allowedDomains)
  }

  /**
   * 検索クエリのサニタイゼーション
   */
  static sanitizeSearchQuery(query: string): string {
    return ContentSanitizer.sanitizeText(query, {
      allowHTML: false,
      maxLength: 100,
      normalizeWhitespace: true,
      stripNewlines: true,
      blockProfanity: false // 検索は緩和
    })
  }
}

// ===========================================
// Zodスキーマ拡張（サニタイゼーション付き）
// ===========================================

export const createSanitizedString = (options: SanitizeOptions = {}) => {
  return z.string().transform((val) => {
    const sanitized = ContentSanitizer.sanitizeText(val, options)
    
    // サニタイゼーション後のバリデーション
    const validation = ContentValidator.validateContent(sanitized)
    if (!validation.isValid && validation.riskLevel === 'high') {
      throw new Error(`Content validation failed: ${validation.issues.join(', ')}`)
    }
    
    return sanitized
  })
}

// 特定用途向けのZodスキーマ
export const sanitizedUserName = createSanitizedString({
  allowHTML: false,
  maxLength: 50,
  normalizeWhitespace: true,
  stripNewlines: true,
  blockProfanity: true
})

export const sanitizedBio = createSanitizedString({
  allowHTML: false,
  maxLength: 500,
  normalizeWhitespace: true,
  stripNewlines: false,
  blockProfanity: true
})

export const sanitizedMessage = createSanitizedString({
  allowHTML: false,
  maxLength: 2000,
  normalizeWhitespace: true,
  stripNewlines: false,
  blockProfanity: true
})

export const sanitizedDisplayId = z.string().transform((val) => {
  return InputSanitizer.sanitizeDisplayId(val)
})

export const sanitizedGameId = createSanitizedString({
  allowHTML: false,
  maxLength: 50,
  normalizeWhitespace: true,
  stripNewlines: true,
  blockProfanity: false
})

export const sanitizedUrl = z.string().transform((val) => {
  const sanitized = InputSanitizer.sanitizeProfileUrl(val)
  if (!sanitized) {
    throw new Error('Invalid URL')
  }
  return sanitized
}).optional()

// ===========================================
// リクエストボディ全体のサニタイゼーション
// ===========================================

export function sanitizeRequestBody(body: unknown): unknown {
  return ContentSanitizer.sanitizeObject(body, {
    allowHTML: false,
    maxLength: 1000,
    normalizeWhitespace: true,
    blockProfanity: true
  })
}

// ===========================================
// ミドルウェア用サニタイゼーション関数
// ===========================================

export function createSanitizationMiddleware() {
  return async (request: Request): Promise<unknown> => {
    try {
      const contentType = request.headers.get('content-type')
      
      if (contentType?.includes('application/json')) {
        const body = await request.json()
        return sanitizeRequestBody(body)
      }
      
      if (contentType?.includes('application/x-www-form-urlencoded')) {
        const formData = await request.formData()
        const sanitizedData: Record<string, unknown> = {}
        
        for (const [key, value] of formData.entries()) {
          if (typeof value === 'string') {
            sanitizedData[InputSanitizer.sanitizeUserName(key)] = 
              ContentSanitizer.sanitizeText(value)
          }
        }
        
        return sanitizedData
      }
      
      return null
    } catch (error) {
      console.error('Sanitization middleware error:', error)
      return null
    }
  }
}

export default InputSanitizer
