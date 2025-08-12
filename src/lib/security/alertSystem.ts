import { SecurityLogLevel } from './requestLogger'

// ===========================================
// セキュリティアラート設定
// ===========================================

interface AlertRule {
  name: string
  threshold: number
  timeWindow: number // milliseconds
  action: 'log' | 'block' | 'notify'
  level: SecurityLogLevel
}

const ALERT_RULES: AlertRule[] = [
  {
    name: 'multiple_failed_auth',
    threshold: 5,
    timeWindow: 5 * 60 * 1000, // 5分
    action: 'block',
    level: SecurityLogLevel.CRITICAL
  },
  {
    name: 'sql_injection_attempts',
    threshold: 3,
    timeWindow: 10 * 60 * 1000, // 10分
    action: 'block',
    level: SecurityLogLevel.CRITICAL
  },
  {
    name: 'suspicious_user_agent',
    threshold: 10,
    timeWindow: 60 * 60 * 1000, // 1時間
    action: 'notify',
    level: SecurityLogLevel.WARNING
  },
  {
    name: 'rate_limit_exceeded',
    threshold: 20,
    timeWindow: 30 * 60 * 1000, // 30分
    action: 'log',
    level: SecurityLogLevel.WARNING
  }
]

// ===========================================
// アラート履歴管理（メモリベース）
// ===========================================

interface AlertEvent {
  ip: string
  eventType: string
  timestamp: number
  userId?: string
}

class SecurityAlertManager {
  private eventHistory: AlertEvent[] = []
  private blockedIPs: Set<string> = new Set()
  private blockExpiry: Map<string, number> = new Map()

  /**
   * セキュリティイベントを記録し、アラートルールをチェック
   */
  recordEvent(ip: string, eventType: string, userId?: string): boolean {
    const now = Date.now()
    
    // 期限切れのブロックを解除
    this.cleanupExpiredBlocks(now)
    
    // IPがブロックされているかチェック
    if (this.blockedIPs.has(ip)) {
      console.warn(`🚫 Blocked IP attempted access: ${ip}`)
      return false // アクセス拒否
    }

    // イベントを記録
    const event: AlertEvent = {
      ip,
      eventType,
      timestamp: now,
      userId
    }
    this.eventHistory.push(event)

    // 古いイベントをクリーンアップ（メモリ管理）
    this.cleanupOldEvents(now)

    // アラートルールをチェック
    this.checkAlertRules(ip, eventType, now)

    return true // アクセス許可
  }

  /**
   * アラートルールのチェック
   */
  private checkAlertRules(ip: string, eventType: string, currentTime: number) {
    for (const rule of ALERT_RULES) {
      const relevantEvents = this.eventHistory.filter(event => 
        event.ip === ip &&
        event.eventType === eventType &&
        currentTime - event.timestamp <= rule.timeWindow
      )

      if (relevantEvents.length >= rule.threshold) {
        this.triggerAlert(rule, ip, relevantEvents)
      }
    }
  }

  /**
   * アラートトリガー
   */
  private triggerAlert(rule: AlertRule, ip: string, events: AlertEvent[]) {
    const alertData = {
      rule: rule.name,
      ip,
      eventCount: events.length,
      timeWindow: rule.timeWindow,
      action: rule.action,
      level: rule.level,
      timestamp: new Date().toISOString(),
      events: events.slice(-5) // 最新5件のイベント
    }

    console.error(`🚨 SECURITY ALERT TRIGGERED:`, alertData)

    switch (rule.action) {
      case 'block':
        this.blockIP(ip, rule.timeWindow)
        console.error(`🚫 IP BLOCKED: ${ip} for ${rule.timeWindow}ms`)
        break
      
      case 'notify':
        // 実際の本番環境では、メール、Slack、Discord等に通知
        console.warn(`📢 SECURITY NOTIFICATION:`, alertData)
        break
      
      case 'log':
        console.info(`📝 SECURITY LOG:`, alertData)
        break
    }

    // 将来的にはここで外部通知サービスを呼び出す
    // await this.sendExternalNotification(alertData)
  }

  /**
   * IPをブロック
   */
  private blockIP(ip: string, duration: number) {
    this.blockedIPs.add(ip)
    this.blockExpiry.set(ip, Date.now() + duration)
  }

  /**
   * 期限切れのブロックを解除
   */
  private cleanupExpiredBlocks(currentTime: number) {
    for (const [ip, expiry] of this.blockExpiry.entries()) {
      if (currentTime > expiry) {
        this.blockedIPs.delete(ip)
        this.blockExpiry.delete(ip)
        console.info(`✅ IP unblocked: ${ip}`)
      }
    }
  }

  /**
   * 古いイベントをクリーンアップ
   */
  private cleanupOldEvents(currentTime: number) {
    const maxAge = Math.max(...ALERT_RULES.map(rule => rule.timeWindow))
    this.eventHistory = this.eventHistory.filter(
      event => currentTime - event.timestamp <= maxAge * 2
    )
  }

  /**
   * IPがブロックされているかチェック
   */
  isBlocked(ip: string): boolean {
    this.cleanupExpiredBlocks(Date.now())
    return this.blockedIPs.has(ip)
  }

  /**
   * セキュリティサマリーを取得
   */
  getSecuritySummary() {
    const now = Date.now()
    const last24Hours = now - (24 * 60 * 60 * 1000)
    
    const recentEvents = this.eventHistory.filter(
      event => event.timestamp > last24Hours
    )

    const eventsByType = recentEvents.reduce((acc, event) => {
      acc[event.eventType] = (acc[event.eventType] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return {
      totalEvents: recentEvents.length,
      eventsByType,
      blockedIPs: Array.from(this.blockedIPs),
      activeBlocks: this.blockedIPs.size,
      timestamp: new Date().toISOString()
    }
  }
}

// グローバルインスタンス
export const securityAlertManager = new SecurityAlertManager()

export default SecurityAlertManager
