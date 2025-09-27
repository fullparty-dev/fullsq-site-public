import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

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
    
    // Supabaseでトークンを検証
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for admin parties list', {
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
      logger.security('Unauthorized admin parties access attempt', {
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
    const searchTerm = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // パーティ検索クエリを構築
    let whereClause: Record<string, unknown> = {};

    if (searchTerm) {
      // ユーザーのdisplayIDで検索
      whereClause = {
        OR: [
          {
            host: {
              displayID: {
                contains: searchTerm,
                mode: 'insensitive'
              }
            }
          },
          {
            members: {
              some: {
                user: {
                  displayID: {
                    contains: searchTerm,
                    mode: 'insensitive'
                  }
                }
              }
            }
          }
        ]
      };
    }

    // パーティ一覧を取得
    const [parties, totalCount] = await Promise.all([
      prisma.party.findMany({
        where: whereClause,
        include: {
          host: {
            select: {
              id: true,
              displayID: true,
              name: true,
              avatarUrl: true
            }
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  displayID: true,
                  name: true,
                  avatarUrl: true
                }
              }
            }
          },
          _count: {
            select: {
              members: true,
              chatMessages: true,
              matchHistory: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.party.count({ where: whereClause })
    ]);

    // 管理者ログを記録
    await prisma.adminLog.create({
      data: {
        adminId: user.id,
        action: 'parties_list',
        resource: 'parties',
        details: {
          searchTerm,
          page,
          limit,
          totalCount,
          resultCount: parties.length
        },
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown'
      }
    });

    logger.userAction('admin_parties_list', user.id, 'admin', {
      searchTerm,
      page,
      limit,
      totalCount,
      resultCount: parties.length
    });

    return NextResponse.json({
      parties,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    console.error('❌ Admin parties list error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error'
      },
      { status: 500 }
    );
  }
}
