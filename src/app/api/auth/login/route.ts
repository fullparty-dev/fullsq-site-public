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
    
    console.log('🔍 ログイン回数更新API呼び出し:', { token: token.substring(0, 20) + '...' });
    
    // Supabaseでトークンを検証
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      console.error('❌ トークン検証失敗:', error);
      logger.security('Invalid token used for login count update', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    console.log('✅ トークン検証成功:', { userId: user.id });

    // まず現在のユーザーアカウント情報を取得
    const currentAccount = await prisma.userAccount.findUnique({
      where: { userId: user.id }
    });

    // 初回ログインかどうかを判定
    const isFirstLogin = !currentAccount?.firstLoginAt;

    console.log('📊 現在のアカウント情報:', { 
      currentLoginCount: currentAccount?.loginCount || 0,
      isFirstLogin,
      hasFirstLoginAt: !!currentAccount?.firstLoginAt
    });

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

    console.log('✅ ログイン回数更新完了:', { 
      newLoginCount: updatedAccount.loginCount,
      isFirstLogin 
    });

    logger.userAction('login_count_updated', user.id, 'user', {
      loginCount: updatedAccount.loginCount + 1
    });

    return NextResponse.json({
      success: true,
      loginCount: updatedAccount.loginCount + 1
    })
    
  } catch (error) {
    console.error('❌ Login count update error:', error);
    logger.error('Login count update error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
