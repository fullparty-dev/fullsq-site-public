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
      logger.security('Unauthorized admin auth-users access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // セキュリティログ
    SecurityRequestLogger.logAuthEvent('admin_auth_users_list', user.id, {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }, true);

    // Supabase Authから全ユーザーを取得（ページネーション対応）
    let allAuthUsers: any[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
    let page = 1;
    const perPage = 1000; // 最大1000件ずつ取得
    
    while (true) {
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers({
        page,
        perPage
      });
      
      if (authError) {
        console.error('Supabase Auth users fetch error:', authError);
        return NextResponse.json(
          { error: 'Failed to fetch auth users' },
          { status: 500 }
        );
      }
      
      if (!authUsers || authUsers.users.length === 0) {
        break; // これ以上ユーザーがない
      }
      
      allAuthUsers = allAuthUsers.concat(authUsers.users);
      
      // 取得したユーザー数がperPageより少ない場合は最後のページ
      if (authUsers.users.length < perPage) {
        break;
      }
      
      page++;
    }
    
    console.log(`Total auth users fetched: ${allAuthUsers.length}`);

    // データベースに存在するユーザーIDのリストを取得
    const dbUsers = await prisma.user.findMany({
      select: { id: true }
    });
    const dbUserIds = new Set(dbUsers.map(u => u.id));

    // レスポンス用のデータを整形
    const formattedUsers = allAuthUsers.map(authUser => {
      const isIncomplete = !dbUserIds.has(authUser.id);
      
      return {
        id: authUser.id,
        email: authUser.email || 'メールアドレスなし',
        createdAt: authUser.created_at,
        lastSignInAt: authUser.last_sign_in_at,
        emailConfirmedAt: authUser.email_confirmed_at,
        isIncomplete: isIncomplete
      };
    });

    // データアクセスログ
    SecurityRequestLogger.logDataAccess('SELECT', 'auth_users', user.id, formattedUsers.length);

    return NextResponse.json({
      users: formattedUsers,
      total: formattedUsers.length,
      incomplete: formattedUsers.filter(u => u.isIncomplete).length
    });

  } catch (error) {
    console.error('❌ Admin auth users list error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
