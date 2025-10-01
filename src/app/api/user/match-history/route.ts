import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/lib/prisma'
import { createServerSupabaseClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json({ error: '無効なトークンです' }, { status: 401 })
    }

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
              include: {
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

  } catch (_error) {
    // エラーログは既にレスポンスで返されるため、console.logは不要
    return NextResponse.json(
      { error: 'マッチ履歴の取得に失敗しました' },
      { status: 500 }
    )
  }
}
