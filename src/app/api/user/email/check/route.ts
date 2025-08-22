import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { logger } from '@/lib/logger'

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

    // 基本的なメールアドレス形式チェック
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: '有効なメールアドレスを入力してください'
      })
    }

    try {
      // Supabaseでメールアドレスの重複チェック
      const supabase = createServerSupabaseClient()
      const { data: { users }, error } = await supabase.auth.admin.listUsers()
      
      if (error) {
        logger.error('Email check database error', error);
        return NextResponse.json({
          available: true,
          reason: 'check_error',
          message: 'チェック中にエラーが発生しました'
        })
      }

      const emailExists = users?.some(user => user.email === email)
      
      if (emailExists) {
        logger.info('Email already exists', { email });
        return NextResponse.json({
          available: false,
          reason: 'already_taken',
          message: 'このメールアドレスは既に使用されています'
        })
      }

      logger.info('Email is available', { email });
      return NextResponse.json({
        available: true,
        reason: 'available',
        message: 'このメールアドレスは利用可能です'
      })

    } catch (dbError) {
      console.error('Email check database error:', dbError);
      logger.error('Email check database error', dbError as Error);
      
      // データベースエラーの場合は、フォーマットチェックのみで許可
      return NextResponse.json({
        available: true,
        reason: 'format_check_only',
        message: 'フォーマットチェックのみ実行しました'
      })
    }

  } catch (error) {
    console.error('Email check error:', error);
    logger.error('Email check error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
