import { NextRequest, NextResponse } from 'next/server'
import rateLimiter, { RATE_LIMITS, getClientIP } from './src/lib/rateLimiter'
import SecurityRequestLogger from './src/lib/security/requestLogger'
import { createCSRFMiddleware } from './src/lib/security/csrfProtection'

export async function middleware(request: NextRequest) {
  const response = NextResponse.next()

  // ===========================================
  // メール変更リダイレクト処理
  // ===========================================
  
  // Supabaseのメール変更リンクを正しいページにリダイレクト
  if (request.nextUrl.pathname === '/' && 
      (request.nextUrl.searchParams.has('token') || request.nextUrl.searchParams.has('code')) && 
      request.nextUrl.searchParams.get('type') === 'email_change') {
    
    const token = request.nextUrl.searchParams.get('token') || request.nextUrl.searchParams.get('code')
    const redirectUrl = new URL('/auth/verify-email-change', request.url)
    redirectUrl.searchParams.set('token', token!)
    redirectUrl.searchParams.set('type', 'email_change')
    
    console.log('📧 Email change redirect:', request.url, '→', redirectUrl.toString())
    return NextResponse.redirect(redirectUrl)
  }

  // ===========================================
  // セキュリティリクエストログ
  // ===========================================
  
  try {
    await SecurityRequestLogger.logRequest(request)
  } catch (error) {
    console.error('Security logging error:', error)
    // ログエラーでもリクエストは継続
  }

  // ===========================================
  // CSRF保護チェック
  // ===========================================
  
  if (request.nextUrl.pathname.startsWith('/api')) {
    // CSRF保護除外パス
    const csrfExemptPaths = [
      '/api/csrf/token',     // CSRFトークン取得API
      '/api/auth/verify',    // 認証確認API（GET）
      '/api/users',          // ユーザー一覧API（GET）
      '/api/user/',          // 個別ユーザー情報（GET）
    ]

    const csrfMiddleware = createCSRFMiddleware(csrfExemptPaths)
    const csrfResult = await csrfMiddleware(request)
    
    if (csrfResult) {
      // CSRF保護でブロックされた場合
      console.warn('🚨 CSRF Protection: Request blocked')
      return csrfResult
    }
  }

  // ===========================================
  // レート制限チェック
  // ===========================================
  
  if (request.nextUrl.pathname.startsWith('/api')) {
    const clientIP = getClientIP(request)
    let rateLimit = RATE_LIMITS.general

    // API種別に応じたレート制限設定
    if (request.nextUrl.pathname.includes('/auth/')) {
      rateLimit = RATE_LIMITS.auth
    } else if (request.nextUrl.pathname.includes('/user/create')) {
      rateLimit = RATE_LIMITS.userCreation
    } else if (request.nextUrl.pathname.includes('/upload')) {
      rateLimit = RATE_LIMITS.upload
    }

    const rateLimitResult = rateLimiter.check(
      `${clientIP}:${request.nextUrl.pathname}`,
      rateLimit.limit,
      rateLimit.windowMs
    )

    // レート制限ヘッダーを追加
    response.headers.set('X-RateLimit-Limit', rateLimit.limit.toString())
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
    response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString())

    if (!rateLimitResult.allowed) {
      console.warn(`🚨 Rate limit exceeded for IP: ${clientIP}, Path: ${request.nextUrl.pathname}`)
      return new NextResponse(
        JSON.stringify({
          error: 'Too many requests',
          message: 'レート制限に達しました。しばらく時間をおいてから再試行してください。',
          resetTime: new Date(rateLimitResult.resetTime).toISOString()
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': rateLimit.limit.toString(),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
          }
        }
      )
    }
  }

  // ===========================================
  // セキュリティヘッダーの設定
  // ===========================================

  // Content Security Policy (CSP) - XSS攻撃防止
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' blob: data: https://ui-avatars.com https://lh3.googleusercontent.com https://avatars.githubusercontent.com https://*.supabase.co;
    font-src 'self' https://fonts.gstatic.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    connect-src 'self' https://*.supabase.co https://vercel.live;
    media-src 'self' https://*.supabase.co;
  `.replace(/\s{2,}/g, ' ').trim()

  response.headers.set('Content-Security-Policy', cspHeader)

  // X-Frame-Options - クリックジャッキング防止
  response.headers.set('X-Frame-Options', 'DENY')

  // X-Content-Type-Options - MIME スニッフィング防止
  response.headers.set('X-Content-Type-Options', 'nosniff')

  // Referrer-Policy - リファラー情報制御
  response.headers.set('Referrer-Policy', 'origin-when-cross-origin')

  // X-DNS-Prefetch-Control - DNSプリフェッチ制御
  response.headers.set('X-DNS-Prefetch-Control', 'on')

  // Strict-Transport-Security (HSTS) - HTTPS強制
  if (request.nextUrl.protocol === 'https:') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    )
  }

  // Permissions-Policy - 機能制限
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self), interest-cohort=()'
  )

  // ===========================================
  // CORS設定 (API専用)
  // ===========================================
  
  if (request.nextUrl.pathname.startsWith('/api')) {
    // 開発環境とプロダクション環境で異なるCORS設定
    const allowedOrigins = process.env.NODE_ENV === 'production' 
      ? ['https://fullsq.gg', 'https://www.fullsq.gg']
      : ['http://localhost:3000', 'http://localhost:3001', 'https://fullsq.gg']

    const origin = request.headers.get('origin')
    
    if (origin && allowedOrigins.includes(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin)
    }
    
    response.headers.set('Access-Control-Allow-Credentials', 'true')
    response.headers.set(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, PATCH, OPTIONS'
    )
    response.headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, Accept, Origin'
    )

    // プリフライトリクエストの処理
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, { status: 200, headers: response.headers })
    }
  }

  // ===========================================
  // セキュリティログ
  // ===========================================
  
  // 疑わしいリクエストをログ
  const userAgent = request.headers.get('user-agent') || ''
  const suspiciousPatterns = [
    'sqlmap', 'nmap', 'nikto', 'dirb', 'gobuster', 'wfuzz',
    'curl', 'wget', 'python-requests', 'bot', 'crawler'
  ]
  
  if (suspiciousPatterns.some(pattern => userAgent.toLowerCase().includes(pattern))) {
    console.warn(`🚨 Suspicious request detected:`, {
      url: request.url,
      userAgent,
      ip: getClientIP(request),
      timestamp: new Date().toISOString()
    })
  }

  return response
}

// ===========================================
// ミドルウェア適用パス設定
// ===========================================

export const config = {
  matcher: [
    /*
     * 以下を除く全てのパスにマッチ:
     * - api (handled by function files)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    {
      source: '/((?!_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
