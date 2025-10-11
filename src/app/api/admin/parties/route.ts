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
  const partyStatusFilter = searchParams.get('partyStatus') || 'all';
  const terminationReasonFilter = searchParams.get('terminationReason') || 'all';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // パーティ検索クエリを構築
    let whereClause: Record<string, unknown> = {};


    // 新しいパーティステータスフィルターを追加
    if (partyStatusFilter !== 'all') {
      whereClause.partyStatus = partyStatusFilter;
    }

    // 終了理由フィルターを追加
    if (terminationReasonFilter !== 'all') {
      whereClause.terminationReason = terminationReasonFilter;
    }

    if (searchTerm) {
      // ユーザーのdisplayIDで検索
      const searchCondition = {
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

      // 既存の条件と検索条件を結合
      if (Object.keys(whereClause).length > 0) {
        whereClause = {
          AND: [
            whereClause,
            searchCondition
          ]
        };
      } else {
        whereClause = searchCondition;
      }
    }


    // パーティ一覧を取得
    const [parties, totalCount] = await Promise.all([
      prisma.party.findMany({
        where: whereClause,
        select: {
          id: true,
          gameTitle: true,
          type: true,
          startAt: true,
          maxMembers: true,
          partyStatus: true,
          recruitmentStatus: true,
          terminationReason: true,
          createdAt: true,
          endedAt: true,
          deletedAt: true,
          hasBeenEstablished: true,
          host: {
            select: {
              id: true,
              displayID: true,
              name: true,
              avatarUrl: true
            }
          },
          creator: {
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

    // パーティ一覧取得は実際の操作ではないため、ログを記録しない

    logger.userAction('admin_parties_list', user.id, 'admin', {
      searchTerm,
      partyStatusFilter,
      terminationReasonFilter,
      page,
      limit,
      totalCount,
      resultCount: parties.length
    });

    // レスポンス用にデータを変換
    const transformedParties = parties.map(party => ({
      ...party,
      partyStatus: party.partyStatus,
      recruitmentStatus: party.recruitmentStatus,
      terminationReason: party.terminationReason
    }));

    return NextResponse.json({
      parties: transformedParties,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (_error) {
    // エラーログは既にレスポンスで返されるため、console.logは不要
    
    return NextResponse.json(
      { 
        error: 'Internal server error'
      },
      { status: 500 }
    );
  }
}
