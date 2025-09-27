import { NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  const response = NextResponse.next()

  // ===========================================
  // 簡素化されたCSP設定
  // ===========================================
  
  if (!request.nextUrl.pathname.startsWith('/api')) {
    const cspHeader = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' blob: data: https://ui-avatars.com https://lh3.googleusercontent.com https://avatars.githubusercontent.com https://*.supabase.co",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co",
      "object-src 'none'",
      "frame-ancestors 'none'"
    ].join('; ')

    response.headers.set('Content-Security-Policy', cspHeader)
  }

  // ===========================================
  // 簡素化されたCORS設定
  // ===========================================
  
  if (request.nextUrl.pathname.startsWith('/api')) {
    const origin = request.headers.get('origin')
    const allowedOrigins = process.env.NODE_ENV === 'production' 
      ? ['https://fullsq.gg', 'https://www.fullsq.gg']
      : ['http://localhost:3000', 'https://fullsq.gg']

    if (origin && allowedOrigins.includes(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin)
      response.headers.set('Access-Control-Allow-Credentials', 'true')
    }
    
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')

    if (request.method === 'OPTIONS') {
      return new NextResponse(null, { status: 200, headers: response.headers })
    }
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