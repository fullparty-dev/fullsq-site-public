import { NextRequest, NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // ユーザー一覧を取得（BAN中のユーザーは除外）
    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        account: {
          accountStatus: {
            not: 'banned'
          }
        }
      },
      include: {
        account: {
          select: {
            role: true,
            accountStatus: true
          }
        }
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: 'desc'
      }
    });

    // 総件数を取得（BAN中のユーザーは除外）
    const totalCount = await prisma.user.count({
      where: {
        deletedAt: null,
        account: {
          accountStatus: {
            not: 'banned'
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        users: users.map(user => ({
          id: user.id,
          displayID: user.displayID,
          name: user.name,
          // emailフィールドは削除（Supabase Authから取得する必要がある場合は別途実装）
          role: user.account?.role || 'user',
          accountStatus: user.account?.accountStatus || 'active',
          createdAt: user.createdAt.toISOString()
        })),
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      }
    });

  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}