import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { searchQuerySchema } from '@/lib/validation/auth';
import { logger } from '@/lib/logger';
import { z } from 'zod';

/**
 * ユーザー一覧を取得するAPI
 * GET /api/users
 * Query Parameters:
 * - include: カンマ区切りで関連データを指定 (account,gameProfile,settings,profile)
 * - limit: 取得件数制限 (デフォルト: 50)
 * - offset: オフセット (デフォルト: 0)
 * - search: displayIDまたは名前で検索
 */
export async function GET(request: NextRequest) {
  console.log('🔥 Users API called - PRISMA VERSION with Supabase DB!');
  
  try {
    const { searchParams } = new URL(request.url);
    
    // クエリパラメータのバリデーション
    let validatedQuery
    try {
      validatedQuery = searchQuerySchema.parse({
        limit: searchParams.get('limit'),
        offset: searchParams.get('offset'),
        search: searchParams.get('search'),
      })
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.security('Invalid query parameters in users API', {
          errors: error.issues,
          userAgent: request.headers.get('user-agent')
        });
        return NextResponse.json(
          {
            success: false,
            message: 'Invalid query parameters',
            errors: error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
          },
          { status: 400 }
        );
      }
      throw error
    }

    const { limit: limitParam, offset: offsetParam, search: searchParam } = validatedQuery

    console.log('👥 ユーザー一覧をPrismaで取得中... (VALIDATED)', {
      limit: limitParam,
      offset: offsetParam,
      search: searchParam
    });

    // 検索条件の構築
    const whereCondition = searchParam ? {
      OR: [
        { displayID: { contains: searchParam, mode: 'insensitive' as const } },
        { name: { contains: searchParam, mode: 'insensitive' as const } }
      ]
    } : {};

    // Prismaでユーザーを取得
    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where: whereCondition,
        select: {
          id: true,
          displayID: true,
          name: true,
          bio: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true
        },
        take: limitParam,
        skip: offsetParam,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where: whereCondition })
    ]);

    console.log(`✅ ${users.length}人のユーザーをPrismaで取得しました (全${totalCount}人中)`);

    return NextResponse.json({
      success: true,
      message: `Prisma経由で${users.length}人のユーザーデータを取得しました`,
      data: users,
      pagination: {
        total: totalCount,
        limit: limitParam,
        offset: offsetParam,
        hasMore: offsetParam + users.length < totalCount
      },
      deployment_status: "PRISMA_VERSION_ACTIVE",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ ユーザー取得エラー:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'ユーザーデータの取得に失敗しました (Prisma版)',
        error: error instanceof Error ? error.message : 'Unknown error',
        deployment_status: "PRISMA_VERSION_ACTIVE",
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}