import { NextRequest, NextResponse } from 'next/server'

import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler'
import { prisma } from '@/lib/prisma'

async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    userId = user.id;

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = (page - 1) * limit

    // ユーザーのマッチ履歴を取得
    const matchHistory = await prisma.matchHistory.findMany({
      where: {
        userId: user.id
      },
      include: {
        party: {
          include: {
            members: {
              select: {
                id: true,
                userId: true,
                joinedAt: true,
                leftAt: true,
                isCompanion: true,
                companionIndex: true,
                representativeMemberId: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    displayID: true,
                    avatarUrl: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    })

    // 総件数を取得
    const totalCount = await prisma.matchHistory.count({
      where: {
        userId: user.id
      }
    })

    return NextResponse.json({
      matchHistory,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'fetch_match_history'
    });
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
