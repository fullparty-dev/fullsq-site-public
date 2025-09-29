import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { profileUpdateSchema } from '@/lib/validation/auth'
import { logger } from '@/lib/logger'
import { withAutoRestrictions } from '@/lib/api-wrapper'

async function handleGET(request: NextRequest) {


  
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')

    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {

      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)

    
    // Supabaseで認証のみ実行
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {

      return NextResponse.json(
        { error: 'Invalid token', details: error?.message },
        { status: 401 }
      )
    }


    logger.userAction('profile_fetch', user.id, 'profile');
    
    // セキュリティログ - 認証成功
    const requestInfo = {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }
    logger.userAction('profile_access', user.id, 'user', requestInfo);

    // Prismaで型安全にデータを取得

    
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true,
          },
        },
        settings: true,
        profile: true
      }
    });

    if (!userData) {

      return NextResponse.json(
        { error: 'User not found', userId: user.id, shouldCreateUser: true },
        { status: 404 }
      )
    }

    // BAN状態チェック
    const accountStatus = userData.account?.accountStatus;
    if (accountStatus === 'banned') {
      // 最新のBAN理由を取得
      const latestBanLog = await prisma.adminLog.findFirst({
        where: {
          action: 'admin_user_ban',
          resource: 'user',
          resourceId: user.id
        },
        orderBy: {
          createdAt: 'desc'
        },
        select: {
          reason: true,
          createdAt: true
        }
      });


      logger.security('Banned user attempted to access profile', {
        userId: user.id,
        displayID: userData.displayID,
        accountStatus: accountStatus,
        userAgent: request.headers.get('user-agent')
      });

      return NextResponse.json(
        { 
          error: 'Account is banned',
          accountStatus: accountStatus,
          message: 'アカウントが停止されています',
          reason: latestBanLog?.reason || '理由が記録されていません'
        },
        { status: 403 }
      )
    }



    // データアクセスログ
    logger.database('SELECT', 'users', { userId: user.id, recordCount: 1 });

    return NextResponse.json({
      user: userData,
    })
    
  } catch (error) {
    
    // Prisma P1001エラー（データベース接続エラー）の特別処理
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P1001') {
      return NextResponse.json(
        { 
          error: 'データベースに接続できません。WiFi環境やネットワーク設定を確認してください。',
          type: 'network_connection_error',
          hint: 'VPN、ファイアウォール、または制限されたWiFi環境が原因の可能性があります。モバイル回線でお試しください。',
          timestamp: new Date().toISOString()
        },
        { status: 503 }
      );
    }
    
    const errorResponse: {
      error: string;
      details: string;
      timestamp: string;
      environment: string;
      stack?: string;
    } = {
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown',
    };
    
    if (process.env.NODE_ENV === 'development') {
      errorResponse.stack = error instanceof Error ? error.stack : undefined;
    }
    
    return NextResponse.json(errorResponse, { status: 500 })
  }
}

async function handlePUT(request: NextRequest) {
  try {
    
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized profile update attempt', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    // Supabaseで認証のみ実行
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      logger.security('Invalid token used for profile update', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }


    const body = await request.json()
    
    // バリデーション
    const validatedData = profileUpdateSchema.parse(body)
    
    logger.userAction('profile_update', user.id, 'profile', {
      updatedFields: Object.keys(validatedData)
    });

    // プロフィールを更新
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: validatedData
    });

    return NextResponse.json({
      success: true,
      message: 'プロフィールを更新しました',
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        displayID: updatedUser.displayID,
        avatarUrl: updatedUser.avatarUrl,
        bannerUrl: updatedUser.bannerUrl,
        bio: updatedUser.bio
      }
    });
    
  } catch (error) {
    if (error instanceof Error) {
      logger.error('Profile update validation error', error);
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    
    logger.error('Profile update error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
export const PUT = withAutoRestrictions(handlePUT); 