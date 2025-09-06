import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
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
      // Prisma DBでチェック
      const existingUser = await prisma.user.findUnique({
        where: { email: email }
      })

      if (existingUser) {
        logger.database('SELECT', 'users', { email: email, found: true })
        return NextResponse.json({
          available: false,
          reason: 'already_taken',
          message: 'このメールアドレスは既に使用されています'
        })
      }

      // Supabase Authでチェック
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

      logger.database('SELECT', 'users', { email: email, found: false })
      return NextResponse.json({
        available: true,
        reason: 'available',
        message: 'このメールアドレスは利用可能です'
      })

    } catch (dbError) {
      console.error('Email check database error:', dbError)
      logger.error('Email check database error', dbError as Error)
      
      // データベースエラーの場合は、フォーマットチェックのみで許可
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
