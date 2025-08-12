import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { profileUpdateSchema } from '@/lib/validation/auth'
import { logger } from '@/lib/logger'
import SecurityRequestLogger from '@/lib/security/requestLogger'

export async function GET(request: NextRequest) {
  console.log('🔥 Profile API called - PRISMA VERSION with Supabase Auth!');
  console.log('🌍 NODE_ENV:', process.env.NODE_ENV);
  
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    console.log('🔑 Auth header:', authHeader ? 'present' : 'missing');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ Unauthorized: Invalid auth header');
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    console.log('🔑 Token length:', token.length);
    
    // Supabaseで認証のみ実行
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      console.error('❌ Token validation failed:', error);
      return NextResponse.json(
        { error: 'Invalid token', details: error?.message },
        { status: 401 }
      )
    }

    console.log('✅ User authenticated:', user.id);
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
    SecurityRequestLogger.logAuthEvent('profile_access', user.id, requestInfo, true);

    // Prismaで型安全にデータを取得
    console.log('🔍 Fetching user data with Prisma for:', user.id);
    
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true
      }
    });

    if (!userData) {
      console.error('❌ User not found in database:', user.id);
      return NextResponse.json(
        { error: 'User not found', userId: user.id, shouldCreateUser: true },
        { status: 404 }
      )
    }

    console.log('✅ User data found:', {
      id: userData.id,
      displayID: userData.displayID,
      name: userData.name,
      hasAccount: !!userData.account,
      hasGameProfile: !!userData.gameProfile,
      hasSettings: !!userData.settings,
      hasProfile: !!userData.profile
    });

    // データアクセスログ
    SecurityRequestLogger.logDataAccess('SELECT', 'users', user.id, 1);

    return NextResponse.json({
      user: userData,
    })
    
  } catch (error) {
    console.error('❌ Profile fetch error:', error);
    console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    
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

export async function PUT(request: NextRequest) {
  try {
    console.log('🛡️ Profile update with CSRF protection')
    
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

    // Prismaで型安全にユーザー情報を更新
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: validatedData.name,
        bio: validatedData.bio,
        devices: validatedData.devices || [],
        updatedAt: new Date(),
      },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true
      }
    });

    logger.database('UPDATE', 'users', { userId: user.id });

    return NextResponse.json({
      user: updatedUser,
      message: 'Profile updated successfully'
    })
    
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