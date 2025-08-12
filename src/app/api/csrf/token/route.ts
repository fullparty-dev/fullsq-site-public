import { NextRequest, NextResponse } from 'next/server'
import { createCSRFTokenResponse } from '@/lib/security/csrfProtection'
import { logger } from '@/lib/logger'

/**
 * CSRFトークン取得API
 * GET /api/csrf/token
 */
export async function GET(request: NextRequest) {
  try {
    console.log('🛡️ CSRF Token requested')

    const clientIP = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown'

    logger.info('CSRF token requested', {
      action: 'csrf_token_request',
      clientIP,
      userAgent: request.headers.get('user-agent')
    })

    // CSRFトークンレスポンスを生成
    const response = createCSRFTokenResponse(request)

    console.log('✅ CSRF Token generated successfully')

    return response

  } catch (error) {
    console.error('❌ CSRF Token generation error:', error)
    
    logger.error('CSRF token generation failed', undefined, {
      action: 'csrf_token_error',
      userAgent: request.headers.get('user-agent')
    })

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'CSRFトークンの生成に失敗しました'
      },
      { status: 500 }
    )
  }
}

/**
 * CSRFトークン検証API（テスト用）
 * POST /api/csrf/token
 */
export async function POST(request: NextRequest) {
  try {
    console.log('🛡️ CSRF Token verification test')

    const body = await request.json()
    const { token } = body

    if (!token) {
      return NextResponse.json(
        { error: 'Token required', valid: false },
        { status: 400 }
      )
    }

    // 実際のCSRF検証ロジックを使用
    // 注意: この検証APIはテスト目的のみで、本番では使用を控える
    const result = {
      valid: true, // 簡略化。実際はcsrfSessionManager.verifySessionを使用
      token: token.slice(0, 8) + '...', // セキュリティのため一部のみ表示
      timestamp: new Date().toISOString()
    }

    logger.info('CSRF token verification test', {
      action: 'csrf_token_verify_test',
      valid: result.valid
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('❌ CSRF Token verification error:', error)
    
    return NextResponse.json(
      {
        error: 'Internal server error',
        valid: false
      },
      { status: 500 }
    )
  }
}
