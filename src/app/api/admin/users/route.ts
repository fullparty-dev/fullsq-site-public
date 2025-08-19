import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import SecurityRequestLogger from '@/lib/security/requestLogger';

export async function GET(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized admin access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // セキュリティログ
    SecurityRequestLogger.logAuthEvent('admin_users_list', user.id, {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }, true);

    // ユーザー一覧を取得
    const users = await prisma.user.findMany({
      include: {
        account: {
          select: {
            accountStatus: true,
            role: true,
            loginCount: true,
            lastLoginAt: true
          }
        },
        gameProfile: {
          select: {
            hostedPartyCount: true,
            joinedPartyCount: true,
            reputationScore: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Supabase Authからメールアドレスを取得
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    if (authError) {
      console.error('Supabase Auth users fetch error:', authError);
    }

    // レスポンス用のデータを整形
    const formattedUsers = users.map(user => {
      // Supabase Authから対応するユーザーのメールアドレスを取得
      const authUser = authUsers?.users.find(authUser => authUser.id === user.id);
      const email = authUser?.email || 'メールアドレスなし';
      
      return {
        id: user.id,
        displayID: user.displayID,
        name: user.name,
        email: email,
        createdAt: user.createdAt.toISOString(),
        accountStatus: user.account?.accountStatus || 'unknown',
        role: user.account?.role || 'user',
        loginCount: user.account?.loginCount || 0,
        lastLoginAt: user.account?.lastLoginAt?.toISOString(),
        hostedPartyCount: user.gameProfile?.hostedPartyCount || 0,
        joinedPartyCount: user.gameProfile?.joinedPartyCount || 0,
        reputationScore: user.gameProfile?.reputationScore || 0,
        deletedAt: user.deletedAt?.toISOString() || null
      };
    });

    // データアクセスログ
    SecurityRequestLogger.logDataAccess('SELECT', 'users', user.id, users.length);

    return NextResponse.json({
      users: formattedUsers,
      total: formattedUsers.length
    });

  } catch (error) {
    console.error('❌ Admin users list error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
