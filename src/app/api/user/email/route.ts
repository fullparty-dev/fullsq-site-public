import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { z } from 'zod'

const emailChangeSchema = z.object({
  newEmail: z.string().email('有効なメールアドレスを入力してください'),
  password: z.string().min(1, 'パスワードを入力してください'),
})

export async function PUT(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized access attempt to email change API', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    // Supabaseでトークンを検証
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      logger.security('Invalid token used for email change', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    // リクエストボディのバリデーション
    let body
    try {
      body = await request.json()
    } catch {
      logger.security('Invalid JSON in email change request', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }

    // Zodスキーマでバリデーション
    let validatedData
    try {
      validatedData = emailChangeSchema.parse(body)
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.security('Invalid input in email change', {
          errors: error.issues,
          userAgent: request.headers.get('user-agent')
        });
        return NextResponse.json(
          { 
            error: 'Invalid input data',
            details: error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
          },
          { status: 400 }
        )
      }
      throw error
    }

    const { newEmail, password } = validatedData

    // 現在のパスワードを確認
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: password,
    })

    if (signInError) {
      logger.security('Invalid password in email change attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'パスワードが正しくありません' },
        { status: 400 }
      )
    }

    // 新しいメールアドレスが既に使用されていないかチェック
    const { data: existingUser } = await supabase.auth.admin.listUsers()
    const emailExists = existingUser?.users.some(u => u.email === newEmail && u.id !== user.id)
    
    if (emailExists) {
      return NextResponse.json(
        { error: 'このメールアドレスは既に使用されています' },
        { status: 400 }
      )
    }

    // Supabase Authでメールアドレスを更新
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      user.id,
      { email: newEmail }
    )

    if (updateError) {
      logger.error('Supabase email update error', updateError);
      return NextResponse.json(
        { error: 'メールアドレスの更新に失敗しました' },
        { status: 500 }
      )
    }

    // メールアドレス変更確認メールを送信
    const { error: emailError } = await supabase.auth.admin.generateLink({
      type: 'email_change',
      email: newEmail,
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/verify`
      }
    })

    if (emailError) {
      logger.error('Email confirmation send error', emailError);
      // メール送信に失敗しても更新は成功とする
    }

    logger.userAction('email_changed', user.id, 'user', {
      oldEmail: user.email,
      newEmail: newEmail
    });

    return NextResponse.json({
      message: 'メールアドレス変更の確認メールを送信しました。新しいメールアドレスを確認して、メール内のリンクをクリックしてください。',
      newEmail: newEmail
    })
    
  } catch (error) {
    logger.error('Email change error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
