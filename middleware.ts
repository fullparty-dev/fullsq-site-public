import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  console.log('🔍 Middleware executing for:', pathname);

  // APIルートのみを対象とする
  if (!pathname.startsWith('/api/')) {
    console.log('⏭️ Middleware: Non-API route, skipping');
    return NextResponse.next();
  }

  // メンテナンス情報取得APIは除外
  if (pathname === '/api/maintenance') {
    console.log('⏭️ Middleware: Maintenance API, skipping');
    return NextResponse.next();
  }

  // 管理者APIは除外（管理者はメンテナンス中でもアクセス可能）
  if (pathname.startsWith('/api/admin/')) {
    console.log('⏭️ Middleware: Admin API, skipping');
    return NextResponse.next();
  }

  try {
    console.log('🔍 Middleware: Checking maintenance status...');
    
    // メンテナンス状態をチェック
    const maintenanceInfo = await prisma.maintenanceInfo.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    console.log('📊 Maintenance info:', {
      isMaintenance: maintenanceInfo?.isMaintenance,
      status: maintenanceInfo?.status
    });

    // メンテナンス中でない場合は通過
    if (!maintenanceInfo?.isMaintenance) {
      console.log('✅ Middleware: Not in maintenance, allowing');
      return NextResponse.next();
    }

    console.log('🚨 Middleware: Maintenance active, checking user permissions...');

    // 認証ヘッダーをチェック
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('🚫 Middleware: No auth header, blocking');
      return NextResponse.json(
        { 
          error: 'Service temporarily unavailable',
          message: 'サービスは現在メンテナンス中です',
          maintenance: true,
          status: maintenanceInfo.status,
          startAt: maintenanceInfo.startAt,
          endAt: maintenanceInfo.endAt,
          message: maintenanceInfo.message
        },
        { status: 503 }
      );
    }

    const token = authHeader.substring(7);
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      console.log('🚫 Middleware: Invalid token, blocking');
      return NextResponse.json(
        { 
          error: 'Service temporarily unavailable',
          message: 'サービスは現在メンテナンス中です',
          maintenance: true,
          status: maintenanceInfo.status,
          startAt: maintenanceInfo.startAt,
          endAt: maintenanceInfo.endAt,
          message: maintenanceInfo.message
        },
        { status: 503 }
      );
    }

    console.log('👤 Middleware: User authenticated:', user.id);

    // 管理者・開発者フラグを持つユーザーは除外
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!dbUser) {
      console.log('🚫 Middleware: User not found in DB, blocking');
      return NextResponse.json(
        { 
          error: 'Service temporarily unavailable',
          message: 'サービスは現在メンテナンス中です',
          maintenance: true,
          status: maintenanceInfo.status,
          startAt: maintenanceInfo.startAt,
          endAt: maintenanceInfo.endAt,
          message: maintenanceInfo.message
        },
        { status: 503 }
      );
    }

    const isAdmin = dbUser.account?.role === 'admin';
    const isDeveloper = dbUser.account?.specialFlags?.includes('developer');

    console.log('🔐 Middleware: User permissions:', {
      role: dbUser.account?.role,
      specialFlags: dbUser.account?.specialFlags,
      isAdmin,
      isDeveloper
    });

    // 管理者・開発者は通過
    if (isAdmin || isDeveloper) {
      console.log('✅ Middleware: Admin/Developer, allowing');
      return NextResponse.next();
    }

    // 一般ユーザーはメンテナンス中としてブロック
    console.log('🚫 Middleware: Regular user, blocking');
    
    logger.security('Maintenance mode: API request blocked', {
      userId: user.id,
      pathname,
      method: request.method,
      userAgent: request.headers.get('user-agent'),
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString()
    });

    return NextResponse.json(
      { 
        error: 'Service temporarily unavailable',
        message: 'サービスは現在メンテナンス中です',
        maintenance: true,
        status: maintenanceInfo.status,
        startAt: maintenanceInfo.startAt,
        endAt: maintenanceInfo.endAt,
        message: maintenanceInfo.message
      },
      { status: 503 }
    );

  } catch (error) {
    console.error('❌ Middleware error:', error);
    logger.error('Maintenance middleware error', error as Error);
    
    // エラー時は安全側に倒してブロック
    return NextResponse.json(
      { 
        error: 'Service temporarily unavailable',
        message: 'サービス状態の確認中です。しばらくお待ちください。',
        maintenance: true
      },
      { status: 503 }
    );
  }
}

export const config = {
  matcher: [
    '/api/party/:path*',
    '/api/user/:path*',
    '/api/users/:path*',
    '/api/parties/:path*'
  ]
};
