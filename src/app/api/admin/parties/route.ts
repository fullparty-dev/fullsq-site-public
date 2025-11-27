import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証・管理者権限チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const searchTerm = searchParams.get('search') || '';
  const partyStatusFilter = searchParams.get('partyStatus') || 'all';
  const terminationReasonFilter = searchParams.get('terminationReason') || 'all';
  const soloSqFilter = searchParams.get('soloSq') || 'all';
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

    // SoloSqフィルターを追加
    if (soloSqFilter === 'solosq') {
      whereClause.isSoloSq = true;
    } else if (soloSqFilter === 'normal') {
      whereClause.isSoloSq = false;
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
          isSoloSq: true,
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
      soloSqFilter,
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

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'admin_parties_list'
    });
  }
}

// 自動制限適用でエクスポート（管理者権限チェックはroute-interceptorで自動適用）
export const GET = withAutoRestrictions(handleGET);
