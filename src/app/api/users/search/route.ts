import { NextRequest, NextResponse } from 'next/server';

import { cleanDisplayId } from '@/lib/display-id-utils';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!query || query.trim().length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          users: [],
          total: 0
        }
      });
    }

    // 検索クエリをクリーンアップ（@を除去）
    const cleanQuery = cleanDisplayId(query.trim());

    if (cleanQuery.length < 2) {
      return NextResponse.json({
        success: true,
        data: {
          users: [],
          total: 0
        }
      });
    }

    // displayIDで部分一致検索（BAN中のユーザーは除外）
    const users = await prisma.user.findMany({
      where: {
        displayID: {
          contains: cleanQuery,
          mode: 'insensitive'
        },
        deletedAt: null,
        account: {
          accountStatus: {
            not: 'banned'
          }
        }
      },
      select: {
        id: true,
        displayID: true,
        name: true,
        avatarUrl: true,
        bio: true
      },
      take: limit,
      orderBy: {
        displayID: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        users: users.map(user => ({
          id: user.id,
          displayID: user.displayID,
          name: user.name,
          avatarUrl: user.avatarUrl,
          bio: user.bio
        })),
        total: users.length
      }
    });

  } catch (_error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
