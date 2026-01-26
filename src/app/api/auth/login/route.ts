import { NextRequest, NextResponse } from 'next/server'

import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { createServerSupabaseClient } from '@/lib/supabase'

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

    // まず現在のユーザーアカウント情報を取得
    const currentAccount = await prisma.userAccount.findUnique({
      where: { userId: user.id }
    });

    // 初回ログインかどうかを判定
    const isFirstLogin = !currentAccount?.firstLoginAt;

    // ユーザーアカウントのloginCountを更新
    const updatedAccount = await prisma.userAccount.update({
      where: { userId: user.id },
      data: {
        loginCount: {
          increment: 1
        },
        lastLoginAt: new Date(),
        ...(isFirstLogin && { firstLoginAt: new Date() })
      }
    });

    logger.userAction('login_count_updated', user.id, 'user', {
      loginCount: updatedAccount.loginCount
    });

    return NextResponse.json({
      success: true,
      loginCount: updatedAccount.loginCount
    })
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    
    // 詳細なエラー情報をコンソールに出力（開発環境）
    console.error('Login count update error - Full error:', {
      name: errorName,
      message: errorMessage,
      stack: errorStack,
      error: error,
      hasDatabaseUrl: !!process.env.DATABASE_URL
    });
    
    logger.error('Login count update error', error as Error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? errorMessage : undefined,
        details: process.env.NODE_ENV === 'development' ? {
          name: errorName,
          hasDatabaseUrl: !!process.env.DATABASE_URL
        } : undefined
      },
      { status: 500 }
    )
  }
}
