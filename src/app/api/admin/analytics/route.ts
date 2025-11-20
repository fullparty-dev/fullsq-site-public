import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

import { getCachedRealtimeActiveUsers } from '@/lib/ga4';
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
      logger.security('Invalid token for admin analytics', {
        error: authError?.message
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // ユーザー情報を取得
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true
      }
    });

    if (!dbUser || !dbUser.account || dbUser.account.role !== 'admin') {
      logger.security('Unauthorized access attempt to admin analytics', {
        userId: user.id
      });
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // キャッシュからGA4のアクティブユーザー数を取得
    // refreshRealtime=trueの場合は強制更新（キャッシュを無視してGA4 APIを呼ぶ）
    const refreshRealtime = request.nextUrl.searchParams.get('refreshRealtime') === 'true';
    const realtimeActiveUsers = await getCachedRealtimeActiveUsers(refreshRealtime);

    // 現在時刻
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // 1. ユーザー統計
    const totalUsers = await prisma.user.count({
      where: { deletedAt: null }
    });

    const todayNewUsers = await prisma.user.count({
      where: {
        deletedAt: null,
        createdAt: { gte: todayStart }
      }
    });

    const activeUsers7Days = await prisma.userAccount.count({
      where: {
        lastLoginAt: { gte: sevenDaysAgo }
      }
    });

    // 2. パーティ統計
    const totalParties = await prisma.party.count();

    const openParties = await prisma.party.count({
      where: { partyStatus: 'open' }
    });

    const todayParties = await prisma.party.count({
      where: {
        createdAt: { gte: todayStart }
      }
    });

    const establishedParties = await prisma.party.count({
      where: { hasBeenEstablished: true }
    });

    const todayEstablished = await prisma.party.count({
      where: {
        hasBeenEstablished: true,
        createdAt: { gte: todayStart }
      }
    });

    // ステータス別
    const partyByStatus = await prisma.party.groupBy({
      by: ['partyStatus'],
      _count: true
    });

    // 終了理由別
    const partyByTerminationReason = await prisma.party.groupBy({
      by: ['terminationReason'],
      _count: true,
      where: {
        partyStatus: 'closed',
        terminationReason: { not: null }
      }
    });

    // 3. ゲーム別統計
    const partyByGame = await prisma.party.groupBy({
      by: ['gameTitle'],
      _count: true,
      orderBy: {
        _count: {
          gameTitle: 'desc'
        }
      }
    });

    const establishedByGame = await prisma.party.groupBy({
      by: ['gameTitle'],
      _count: true,
      where: {
        hasBeenEstablished: true
      }
    });

    // 4. 評価統計
    const totalEvaluations = await prisma.userGameProfile.aggregate({
      _sum: {
        goodEvaluations: true,
        badEvaluations: true
      }
    });

    // 今日の評価数は、今日更新されたpartyReviewがあるRelationをカウント
    const todayEvaluationsResult = await prisma.userRelation.findMany({
      where: {
        updatedAt: { gte: todayStart }
      },
      select: {
        partyReview: true
      }
    });
    
    const todayEvaluations = todayEvaluationsResult.filter(
      (relation) => relation.partyReview !== null
    ).length;

    const goodEvaluations = totalEvaluations._sum.goodEvaluations || 0;
    const badEvaluations = totalEvaluations._sum.badEvaluations || 0;
    const totalEvals = goodEvaluations + badEvaluations;
    const goodRate = totalEvals > 0 ? (goodEvaluations / totalEvals) * 100 : 0;

    // 5. アカウントステータス別
    const usersByStatus = await prisma.userAccount.groupBy({
      by: ['accountStatus'],
      _count: true
    });

    // レスポンス
    const analytics = {
      users: {
        total: totalUsers,
        todayNew: todayNewUsers,
        active7Days: activeUsers7Days,
        byStatus: usersByStatus
      },
      parties: {
        total: totalParties,
        open: openParties,
        todayCreated: todayParties,
        established: establishedParties,
        todayEstablished: todayEstablished,
        successRate: totalParties > 0 ? (establishedParties / totalParties) * 100 : 0,
        todaySuccessRate: todayParties > 0 ? (todayEstablished / todayParties) * 100 : 0,
        byStatus: partyByStatus,
        byTerminationReason: partyByTerminationReason,
        byGame: partyByGame,
        establishedByGame: establishedByGame
      },
      evaluations: {
        total: totalEvals,
        good: goodEvaluations,
        bad: badEvaluations,
        goodRate: goodRate,
        todayTotal: todayEvaluations
      },
      // アクセス統計（現在は実データなし - YouTuber案件前のベースライン）
      access: {
        totalPageViews: 0, // YouTuber案件前のベースライン
        uniqueVisitors: realtimeActiveUsers ?? 0,
        todayPageViews: 0, // YouTuber案件前のベースライン
        topPages: [], // YouTuber案件前のベースライン
        // 将来の機能用データ
        dailyStats: [],
        hourlyStats: [],
        referrers: [],
        deviceStats: []
      }
    };

    logger.info('Analytics data fetched successfully', { userId: user.id });

    return NextResponse.json({
      success: true,
      analytics
    });

  } catch (error) {
    logger.error('Failed to fetch analytics', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

