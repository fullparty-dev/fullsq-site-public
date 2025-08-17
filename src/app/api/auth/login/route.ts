import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized access attempt to login count update API', {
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
      logger.security('Invalid token used for login count update', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    // ユーザーアカウントのloginCountを更新
    const updatedAccount = await prisma.userAccount.update({
      where: { userId: user.id },
      data: {
        loginCount: {
          increment: 1
        },
        lastLoginAt: new Date(),
        firstLoginAt: {
          set: undefined // 初回ログイン時のみ設定
        }
      }
    });

    // 初回ログインの場合はfirstLoginAtを設定
    if (!updatedAccount.firstLoginAt) {
      await prisma.userAccount.update({
        where: { userId: user.id },
        data: {
          firstLoginAt: new Date()
        }
      });
    }

    logger.userAction('login_count_updated', user.id, 'user', {
      loginCount: updatedAccount.loginCount + 1
    });

    return NextResponse.json({
      success: true,
      loginCount: updatedAccount.loginCount + 1
    })
    
  } catch (error) {
    logger.error('Login count update error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
