import { NextRequest } from 'next/server'
import { getClientIP } from '@/lib/rateLimiter'
import { logger } from '@/lib/logger'

// ===========================================
// セキュリティログレベル
// ===========================================

export enum SecurityLogLevel {
  INFO = 'info',
  WARNING = 'warning', 
  CRITICAL = 'critical',
  SUSPICIOUS = 'suspicious'
}

// ===========================================
// リクエスト情報インターface
// ===========================================

interface RequestInfo {
  method: string
  url: string
  path: string
  userAgent: string
  ip: string
  referer?: string
  timestamp: string
  headers: Record<string, string>
  queryParams: Record<string, string>
}

interface SecurityEvent {
  type: string
  level: SecurityLogLevel
  message: string
  requestInfo: RequestInfo
  details?: Record<string, unknown>
  userId?: string
  sessionId?: string
}

// ===========================================
// セキュリティパターン検出
// ===========================================

const SECURITY_PATTERNS = {
  // SQLインジェクション試行
  SQL_INJECTION: [
    /union.*select/i,
    /select.*from/i,
    /insert.*into/i,
    /delete.*from/i,
    /drop.*table/i,
    /update.*set/i,
    /exec.*sp_/i,
    /script.*alert/i,
    /'.*or.*'.*='/i,
    /--.*$/m,
    /\/\*.*\*\//
  ],

  // XSS攻撃試行
  XSS_ATTACK: [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/i,
    /on\w+\s*=/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /eval\s*\(/i,
    /expression\s*\(/i
  ],

  // パストラバーサル
  PATH_TRAVERSAL: [
    /\.\.[\/\\]/,
    /\.\.%2f/i,
    /\.\.%5c/i,
    /%2e%2e%2f/i,
    /%2e%2e%5c/i
  ],

  // コマンドインジェクション
  COMMAND_INJECTION: [
    /;\s*(cat|ls|pwd|whoami|id|uname)/i,
    /\|\s*(cat|ls|pwd|whoami|id|uname)/i,
    /`.*`/,
    /\$\(.*\)/,
    /&&\s*(cat|ls|pwd)/i
  ],

  // 疑わしいユーザーエージェント
  SUSPICIOUS_USER_AGENTS: [
    /sqlmap/i,
    /nmap/i,
    /nikto/i,
    /dirb/i,
    /gobuster/i,
    /wfuzz/i,
    /burp/i,
    /zap/i,
    /masscan/i,
    /nessus/i
  ]
}

// ===========================================
// リクエスト情報抽出
// ===========================================

function extractRequestInfo(request: NextRequest): RequestInfo {
  const url = new URL(request.url)
  const headers: Record<string, string> = {}
  const queryParams: Record<string, string> = {}

  // ヘッダー情報を抽出（センシティブ情報は除外）
  request.headers.forEach((value, key) => {
    if (!['authorization', 'cookie', 'x-api-key'].includes(key.toLowerCase())) {
      headers[key] = value
    }
  })

  // クエリパラメータを抽出
  url.searchParams.forEach((value, key) => {
    queryParams[key] = value
  })

  return {
    method: request.method,
    url: request.url,
    path: url.pathname,
    userAgent: request.headers.get('user-agent') || 'unknown',
    ip: getClientIP(request),
    referer: request.headers.get('referer') || undefined,
    timestamp: new Date().toISOString(),
    headers,
    queryParams
  }
}

// ===========================================
// セキュリティパターン検出機能
// ===========================================

function detectSecurityThreats(content: string, requestInfo: RequestInfo): SecurityEvent[] {
  const events: SecurityEvent[] = []

  // SQLインジェクション検出
  for (const pattern of SECURITY_PATTERNS.SQL_INJECTION) {
    if (pattern.test(content)) {
      events.push({
        type: 'SQL_INJECTION_ATTEMPT',
        level: SecurityLogLevel.CRITICAL,
        message: `SQL injection attempt detected: ${pattern.source}`,
        requestInfo,
        details: { pattern: pattern.source, content: content.slice(0, 200) }
      })
    }
  }

  // XSS攻撃検出
  for (const pattern of SECURITY_PATTERNS.XSS_ATTACK) {
    if (pattern.test(content)) {
      events.push({
        type: 'XSS_ATTEMPT',
        level: SecurityLogLevel.CRITICAL,
        message: `XSS attack attempt detected: ${pattern.source}`,
        requestInfo,
        details: { pattern: pattern.source, content: content.slice(0, 200) }
      })
    }
  }

  // パストラバーサル検出
  for (const pattern of SECURITY_PATTERNS.PATH_TRAVERSAL) {
    if (pattern.test(content)) {
      events.push({
        type: 'PATH_TRAVERSAL_ATTEMPT',
        level: SecurityLogLevel.CRITICAL,
        message: `Path traversal attempt detected: ${pattern.source}`,
        requestInfo,
        details: { pattern: pattern.source, content: content.slice(0, 200) }
      })
    }
  }

  // コマンドインジェクション検出
  for (const pattern of SECURITY_PATTERNS.COMMAND_INJECTION) {
    if (pattern.test(content)) {
      events.push({
        type: 'COMMAND_INJECTION_ATTEMPT',
        level: SecurityLogLevel.CRITICAL,
        message: `Command injection attempt detected: ${pattern.source}`,
        requestInfo,
        details: { pattern: pattern.source, content: content.slice(0, 200) }
      })
    }
  }

  return events
}

// ===========================================
// ユーザーエージェント検証
// ===========================================

function checkSuspiciousUserAgent(userAgent: string, requestInfo: RequestInfo): SecurityEvent[] {
  const events: SecurityEvent[] = []

  for (const pattern of SECURITY_PATTERNS.SUSPICIOUS_USER_AGENTS) {
    if (pattern.test(userAgent)) {
      events.push({
        type: 'SUSPICIOUS_USER_AGENT',
        level: SecurityLogLevel.WARNING,
        message: `Suspicious user agent detected: ${userAgent}`,
        requestInfo,
        details: { userAgent }
      })
    }
  }

  return events
}

// ===========================================
// メインセキュリティロガー
// ===========================================

export class SecurityRequestLogger {
  
  /**
   * リクエストのセキュリティチェックとログ記録
   */
  static async logRequest(request: NextRequest, body?: unknown): Promise<SecurityEvent[]> {
    const requestInfo = extractRequestInfo(request)
    const events: SecurityEvent[] = []

    // 基本的なリクエスト情報をログ
    logger.info('Request logged', {
      method: requestInfo.method,
      path: requestInfo.path,
      ip: requestInfo.ip,
      userAgent: requestInfo.userAgent,
      timestamp: requestInfo.timestamp
    })

    // ユーザーエージェントチェック
    events.push(...checkSuspiciousUserAgent(requestInfo.userAgent, requestInfo))

    // URL/パスのセキュリティチェック
    const urlContent = `${requestInfo.path} ${Object.values(requestInfo.queryParams).join(' ')}`
    events.push(...detectSecurityThreats(urlContent, requestInfo))

    // リクエストボディのセキュリティチェック
    if (body) {
      const bodyContent = typeof body === 'string' ? body : JSON.stringify(body)
      events.push(...detectSecurityThreats(bodyContent, requestInfo))
    }

    // セキュリティイベントをログ出力
    for (const event of events) {
      switch (event.level) {
        case SecurityLogLevel.CRITICAL:
          console.error('🚨 CRITICAL SECURITY EVENT:', event)
          logger.error('Critical security event', undefined, { 
            action: event.type, 
            userId: event.userId
          })
          break
        case SecurityLogLevel.WARNING:
          console.warn('⚠️ SECURITY WARNING:', event)
          logger.warn('Security warning', { 
            action: event.type, 
            userId: event.userId
          })
          break
        case SecurityLogLevel.SUSPICIOUS:
          console.log('🔍 SUSPICIOUS ACTIVITY:', event)
          logger.info('Suspicious activity', { 
            action: event.type, 
            userId: event.userId
          })
          break
        default:
          logger.info('Security event', { 
            action: event.type, 
            userId: event.userId
          })
      }
    }

    return events
  }

  /**
   * 認証イベントログ
   */
  static logAuthEvent(event: string, userId: string, requestInfo: RequestInfo, success: boolean = true) {
    const logData = {
      type: 'AUTH_EVENT',
      event,
      userId,
      success,
      requestInfo,
      timestamp: new Date().toISOString()
    }

    if (success) {
      logger.info(`Auth success: ${event}`, logData)
    } else {
      logger.warn(`Auth failure: ${event}`, logData)
      console.warn('🔐 AUTH FAILURE:', logData)
    }
  }

  /**
   * データアクセスログ
   */
  static logDataAccess(operation: string, table: string, userId?: string, recordCount?: number) {
    const logData = {
      type: 'DATA_ACCESS',
      operation,
      table,
      userId,
      recordCount,
      timestamp: new Date().toISOString()
    }

    logger.info(`Data access: ${operation} on ${table}`, logData)
  }
}

export default SecurityRequestLogger
