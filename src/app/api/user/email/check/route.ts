import { NextRequest, NextResponse } from 'next/server'
// import { prisma } from '@/lib/prisma' // DBのemailフィールドが削除されたため不要
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { logger } from '@/lib/logger'

config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // メールアドレスの形式チェック
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: '有効なメールアドレスを入力してください'
      })
    }

    try {
      // Supabase Authでチェック（DBのemailフィールドは削除されたため）
      const { data: authUsers } = await supabase.auth.admin.listUsers()
      const existingAuthUser = authUsers?.users?.find(u => u.email === email)

      if (existingAuthUser) {
        logger.info('Email exists in Supabase Auth', { email: email })
        return NextResponse.json({
          available: false,
          reason: 'already_taken',
          message: 'このメールアドレスは既に使用されています'
        })
      }

      logger.info('Email check completed', { email: email, found: false })
      return NextResponse.json({
        available: true,
        reason: 'available',
        message: 'このメールアドレスは利用可能です'
      })

    } catch (authError) {
      console.error('Email check auth error:', authError)
      logger.error('Email check auth error', authError as Error)
      
      // 認証エラーの場合は、フォーマットチェックのみで許可
      return NextResponse.json({
        available: true,
        reason: 'format_check_only',
        message: 'フォーマットチェックのみ実行しました'
      })
    }

  } catch (error) {
    console.error('Email check error:', error)
    logger.error('Email check error', error as Error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
