import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json(
        { error: '確認トークンが必要です' },
        { status: 400 }
      )
    }

    // トークンでユーザーアカウントを検索
    const userAccount = await prisma.userAccount.findFirst({
      where: {
        emailChangeToken: token,
        emailChangeTokenExpires: {
          gt: new Date()
        }
      },
      include: {
        user: true
      }
    })

    if (!userAccount) {
      return NextResponse.json(
        { error: '無効なトークンまたは期限切れです' },
        { status: 400 }
      )
    }

    const { pendingEmailChange } = userAccount

    if (!pendingEmailChange) {
      return NextResponse.json(
        { error: '変更予定のメールアドレスが見つかりません' },
        { status: 400 }
      )
    }

    // Supabase Authでメールアドレスを更新
    const supabase = createServerSupabaseClient()
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      userAccount.userId,
      { email: pendingEmailChange }
    )

    if (updateError) {
      logger.error('Supabase email update error', updateError);
      return NextResponse.json(
        { error: 'メールアドレスの更新に失敗しました' },
        { status: 500 }
      )
    }

    // トークンをクリア
    await prisma.userAccount.update({
      where: { userId: userAccount.userId },
      data: {
        emailChangeToken: null,
        emailChangeTokenExpires: null,
        pendingEmailChange: null
      }
    })

    // メールアドレス変更機能は現在開発中のため、ログは記録しない

    return NextResponse.json({
      message: 'メールアドレスが正常に変更されました',
      newEmail: pendingEmailChange
    })

  } catch (error) {
    logger.error('Email verification error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
