// コンテンツサニタイゼーションとバリデーション

// ===========================================
// サニタイゼーション設定
// ===========================================

export interface SanitizeOptions {
  allowHTML?: boolean
  maxLength?: number
  stripNewlines?: boolean
  normalizeWhitespace?: boolean
  removeEmojis?: boolean
  allowedDomains?: string[]
  blockProfanity?: boolean
}

// デフォルトオプション
const DEFAULT_OPTIONS: SanitizeOptions = {
  allowHTML: false,
  maxLength: 1000,
  stripNewlines: false,
  normalizeWhitespace: true,
  removeEmojis: false,
  allowedDomains: [],
  blockProfanity: true
}

// ===========================================
// 危険なパターンの定義
// ===========================================

const DANGEROUS_PATTERNS = {
  // XSS攻撃パターン
  XSS: [
    /<script[^>]*>.*?<\/script>/gi,
    /<iframe[^>]*>.*?<\/iframe>/gi,
    /<object[^>]*>.*?<\/object>/gi,
    /<embed[^>]*>/gi,
    /<link[^>]*>/gi,
    /<meta[^>]*>/gi,
    /javascript:/gi,
    /vbscript:/gi,
    /on\w+\s*=/gi,
    /expression\s*\(/gi,
    /@import/gi,
    /url\s*\(/gi
  ],

  // SQLインジェクション
  SQL_INJECTION: [
    /(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\bunion\b)[\s\S]*?(\bfrom\b|\binto\b|\bset\b|\bwhere\b)/gi,
    /--[\s\S]*$/gm,
    /\/\*[\s\S]*?\*\//g,
    /;\s*(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b)/gi
  ],

  // 不正なプロトコル
  PROTOCOLS: [
    /data:/gi,
    /file:/gi,
    /ftp:/gi,
    /gopher:/gi,
    /ldap:/gi,
    /mailto:/gi,
    /news:/gi,
    /telnet:/gi
  ],

  // HTMLエンティティ攻撃
  HTML_ENTITIES: [
    /&lt;script/gi,
    /&gt;.*?&lt;\/script&gt;/gi,
    /&#x?[0-9a-f]+;/gi
  ]
}

// 不適切な言葉のリスト（基本的なもの）
const PROFANITY_LIST = [
  // 日本語
  'ばか', 'アホ', 'クソ', 'うざい', 'きもい', 'うんこ', 'しね',
  // 英語（基本的なもの）
  'stupid', 'idiot', 'hate', 'kill', 'die'
]

// ===========================================
// メインサニタイザークラス
// ===========================================

export class ContentSanitizer {
  
  /**
   * テキストの包括的なサニタイゼーション
   */
  static sanitizeText(input: string, options: SanitizeOptions = {}): string {
    const opts = { ...DEFAULT_OPTIONS, ...options }
    let sanitized = input

    // 1. 基本的な正規化
    sanitized = this.normalizeInput(sanitized, opts)

    // 2. 危険なパターンの除去
    sanitized = this.removeDangerousPatterns(sanitized)

    // 3. HTMLの処理
    if (!opts.allowHTML) {
      sanitized = this.stripHTML(sanitized)
    } else {
      sanitized = this.sanitizeHTML(sanitized)
    }

    // 4. 不適切なコンテンツのフィルタリング
    if (opts.blockProfanity) {
      sanitized = this.filterProfanity(sanitized)
    }

    // 5. 長さ制限
    if (opts.maxLength && sanitized.length > opts.maxLength) {
      sanitized = sanitized.substring(0, opts.maxLength)
    }

    return sanitized.trim()
  }

  /**
   * 入力の正規化
   */
  private static normalizeInput(input: string, options: SanitizeOptions): string {
    let normalized = input

    // Unicode正規化
    normalized = normalized.normalize('NFKC')

    // 制御文字の除去
    normalized = normalized.replace(/[\x00-\x1F\x7F-\x9F]/g, '')

    // 改行の処理
    if (options.stripNewlines) {
      normalized = normalized.replace(/[\r\n]+/g, ' ')
    }

    // 空白の正規化
    if (options.normalizeWhitespace) {
      normalized = normalized.replace(/\s+/g, ' ')
    }

    // 絵文字の除去（オプション）
    if (options.removeEmojis) {
      // 基本的な絵文字パターン
      normalized = normalized.replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu, '')
    }

    return normalized
  }

  /**
   * 危険なパターンの除去
   */
  private static removeDangerousPatterns(input: string): string {
    let cleaned = input

    // XSS攻撃パターンの除去
    for (const pattern of DANGEROUS_PATTERNS.XSS) {
      cleaned = cleaned.replace(pattern, '')
    }

    // SQLインジェクションパターンの除去
    for (const pattern of DANGEROUS_PATTERNS.SQL_INJECTION) {
      cleaned = cleaned.replace(pattern, '[FILTERED]')
    }

    // 不正なプロトコルの除去
    for (const pattern of DANGEROUS_PATTERNS.PROTOCOLS) {
      cleaned = cleaned.replace(pattern, 'blocked:')
    }

    // HTMLエンティティ攻撃の除去
    for (const pattern of DANGEROUS_PATTERNS.HTML_ENTITIES) {
      cleaned = cleaned.replace(pattern, '')
    }

    return cleaned
  }

  /**
   * HTMLタグの完全除去
   */
  private static stripHTML(input: string): string {
    return input.replace(/<[^>]*>/g, '')
  }

  /**
   * 安全なHTMLのみを許可
   */
  private static sanitizeHTML(input: string): string {
    // 許可するタグのホワイトリスト
    const allowedTags = ['b', 'i', 'em', 'strong', 'p', 'br']
    const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g

    return input.replace(tagPattern, (match, tagName) => {
      if (allowedTags.includes(tagName.toLowerCase())) {
        // 許可されたタグでも属性は除去
        return `<${tagName.toLowerCase()}>`
      }
      return '' // 許可されていないタグは除去
    })
  }

  /**
   * 不適切な言葉のフィルタリング
   */
  private static filterProfanity(input: string): string {
    let filtered = input

    for (const word of PROFANITY_LIST) {
      const pattern = new RegExp(`\\b${word}\\b`, 'gi')
      filtered = filtered.replace(pattern, '*'.repeat(word.length))
    }

    return filtered
  }

  /**
   * URLの検証とサニタイゼーション
   */
  static sanitizeURL(url: string, allowedDomains: string[] = []): string | null {
    try {
      const urlObj = new URL(url)

      // 許可されたプロトコルのみ
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return null
      }

      // ドメイン制限がある場合
      if (allowedDomains.length > 0) {
        const hostname = urlObj.hostname.toLowerCase()
        const isAllowed = allowedDomains.some(domain => 
          hostname === domain || hostname.endsWith(`.${domain}`)
        )
        if (!isAllowed) {
          return null
        }
      }

      // 危険なパラメータの除去
      urlObj.searchParams.delete('javascript')
      urlObj.searchParams.delete('vbscript')

      return urlObj.toString()
    } catch {
      return null
    }
  }

  /**
   * ファイル名のサニタイゼーション
   */
  static sanitizeFileName(fileName: string): string {
    // 危険な文字の除去
    let sanitized = fileName.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    
    // 連続するピリオドの除去（パストラバーサル対策）
    sanitized = sanitized.replace(/\.{2,}/g, '.')
    
    // 先頭・末尾のピリオドとスペースの除去
    sanitized = sanitized.replace(/^[\s.]+|[\s.]+$/g, '')
    
    // 予約語の回避（Windows）
    const reservedNames = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i
    if (reservedNames.test(sanitized)) {
      sanitized = `_${sanitized}`
    }
    
    // 最大長制限
    if (sanitized.length > 255) {
      const extension = sanitized.substring(sanitized.lastIndexOf('.'))
      const baseName = sanitized.substring(0, 255 - extension.length)
      sanitized = baseName + extension
    }
    
    return sanitized || 'unnamed'
  }

  /**
   * JSONオブジェクトの再帰的サニタイゼーション
   */
  static sanitizeObject(obj: unknown, options: SanitizeOptions = {}): unknown {
    if (typeof obj === 'string') {
      return this.sanitizeText(obj, options)
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.sanitizeObject(item, options))
    }
    
    if (obj && typeof obj === 'object') {
      const sanitizedObj: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(obj)) {
        // キーもサニタイズ
        const sanitizedKey = this.sanitizeText(key, { allowHTML: false, maxLength: 100 })
        sanitizedObj[sanitizedKey] = this.sanitizeObject(value, options)
      }
      return sanitizedObj
    }
    
    return obj
  }
}

// ===========================================
// バリデーション関数
// ===========================================

export class ContentValidator {
  
  /**
   * コンテンツの安全性検証
   */
  static validateContent(content: string): {
    isValid: boolean
    issues: string[]
    riskLevel: 'low' | 'medium' | 'high'
  } {
    const issues: string[] = []
    let riskLevel: 'low' | 'medium' | 'high' = 'low'

    // XSS攻撃の検出
    for (const pattern of DANGEROUS_PATTERNS.XSS) {
      if (pattern.test(content)) {
        issues.push('XSS attack pattern detected')
        riskLevel = 'high'
      }
    }

    // SQLインジェクションの検出
    for (const pattern of DANGEROUS_PATTERNS.SQL_INJECTION) {
      if (pattern.test(content)) {
        issues.push('SQL injection pattern detected')
        riskLevel = 'high'
      }
    }

    // 不正なプロトコルの検出
    for (const pattern of DANGEROUS_PATTERNS.PROTOCOLS) {
      if (pattern.test(content)) {
        issues.push('Dangerous protocol detected')
        if (riskLevel === 'low') riskLevel = 'medium'
      }
    }

    // 過度に長いコンテンツ
    if (content.length > 10000) {
      issues.push('Content too long')
      if (riskLevel === 'low') riskLevel = 'medium'
    }

    // 制御文字の検出
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(content)) {
      issues.push('Control characters detected')
      if (riskLevel === 'low') riskLevel = 'medium'
    }

    return {
      isValid: issues.length === 0,
      issues,
      riskLevel
    }
  }

  /**
   * ファイルタイプの検証
   */
  static validateFileType(fileName: string, allowedTypes: string[]): boolean {
    const extension = fileName.toLowerCase().split('.').pop()
    return extension ? allowedTypes.includes(extension) : false
  }

  /**
   * 画像ファイルの安全性検証
   */
  static validateImageFile(buffer: ArrayBuffer): {
    isValid: boolean
    type?: string
    issues: string[]
  } {
    const view = new Uint8Array(buffer)
    const issues: string[] = []

    // ファイルシグネチャの検証
    const signatures = {
      'image/jpeg': [0xFF, 0xD8, 0xFF],
      'image/png': [0x89, 0x50, 0x4E, 0x47],
      'image/gif': [0x47, 0x49, 0x46],
      'image/webp': [0x52, 0x49, 0x46, 0x46]
    }

    let detectedType: string | undefined

    for (const [type, signature] of Object.entries(signatures)) {
      if (signature.every((byte, index) => view[index] === byte)) {
        detectedType = type
        break
      }
    }

    if (!detectedType) {
      issues.push('Invalid image file signature')
    }

    // ファイルサイズチェック（10MB制限）
    if (buffer.byteLength > 10 * 1024 * 1024) {
      issues.push('File too large')
    }

    return {
      isValid: issues.length === 0,
      type: detectedType,
      issues
    }
  }
}

export default ContentSanitizer
