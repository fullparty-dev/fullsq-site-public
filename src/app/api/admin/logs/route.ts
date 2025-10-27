import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Missing or invalid auth header for admin logs', {
        hasHeader: !!authHeader,
        headerValue: authHeader ? authHeader.substring(0, 20) + '...' : 'none'
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    // Supabaseでトークンを検証
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for admin logs list', {
        error: authError?.message,
        token: token.substring(0, 10) + '...'
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // ユーザー情報を取得
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!dbUser || !dbUser.account || dbUser.account.role !== 'admin') {
      logger.security('Unauthorized admin logs access attempt', {
        userId: user.id,
        role: dbUser?.account?.role
      });
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;
    const action = searchParams.get('action') || '';
    const resource = searchParams.get('resource') || '';
    const adminId = searchParams.get('adminId') || '';

    // ログ検索クエリを構築
    const whereClause: Record<string, unknown> = {};

    if (action) {
      whereClause.action = {
        contains: action,
        mode: 'insensitive'
      };
    }

    if (resource) {
      whereClause.resource = {
        contains: resource,
        mode: 'insensitive'
      };
    }

    if (adminId) {
      whereClause.adminId = adminId;
    }

    // 管理者ログ一覧を取得
    const [logs, totalCount] = await Promise.all([
      prisma.adminLog.findMany({
        where: whereClause,
        include: {
          admin: {
            select: {
              id: true,
              displayID: true,
              name: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.adminLog.count({ where: whereClause })
    ]);

    // ログ一覧取得は実際の操作ではないため、ログを記録しない

    logger.userAction('admin_logs_list', user.id, 'admin', {
      action,
      resource,
      adminId,
      page,
      limit,
      totalCount,
      resultCount: logs.length
    });

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    logger.error('Admin logs API error', error as Error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      },
      { status: 500 }
    );
  }
}
