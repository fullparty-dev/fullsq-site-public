import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

import { getCachedRealtimeActiveUsers, fetchTotalPageViews, fetchTodayPageViews, fetchTotalSessions, fetchTodaySessions, fetchAverageSessionDuration, fetchDailyStats } from '@/lib/ga4';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { getJSTTodayStart, getJSTDaysAgoStart } from '@/lib/utils';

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

    // JST区切りで日付を計算
    const todayStart = getJSTTodayStart();
    const sevenDaysAgo = getJSTDaysAgoStart(7);
    
    // GA4データを取得
    const refreshRealtime = request.nextUrl.searchParams.get('refreshRealtime') === 'true';
    const [totalPageViews, todayPageViews, totalSessions, todaySessions, averageSessionDuration, realtimeActiveUsers, dailyStats] = await Promise.all([
      fetchTotalPageViews(),
      fetchTodayPageViews(),
      fetchTotalSessions(),
      fetchTodaySessions(),
      fetchAverageSessionDuration(),
      getCachedRealtimeActiveUsers(refreshRealtime),
      fetchDailyStats(7)
    ]);
    
    // UI操作イベントのデータを取得（過去7日間、DBから）
    // イベント名ごとに集計して、件数が多い順に上位10件を取得
    
    // イベント名ごとに集計
    const eventCounts = await prisma.uIEvent.groupBy({
      by: ['eventName'],
      where: {
        createdAt: { gte: sevenDaysAgo }
      },
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: 10
    });
    
    // 上位10件のイベントの最新データを取得（各イベント名ごとに最新1件ずつ）
    const rawEvents: Array<{
      id: string;
      eventName: string;
      eventData: unknown;
      location: string | null;
      userId: string | null;
      createdAt: Date;
      count: number;
    }> = [];
    
    for (const eventCount of eventCounts) {
      // 各イベント名の最新1件を取得
      const latestEvent = await prisma.uIEvent.findFirst({
        where: {
          eventName: eventCount.eventName,
          createdAt: { gte: sevenDaysAgo }
        },
        orderBy: {
          createdAt: 'desc'
        },
        select: {
          id: true,
          eventName: true,
          eventData: true,
          location: true,
          userId: true,
          createdAt: true
        }
      });
      
      if (latestEvent) {
        rawEvents.push({
          ...latestEvent,
          count: eventCount._count.id
        });
      }
    }
    
    // 件数順にソート（念のため）
    rawEvents.sort((a, b) => b.count - a.count);
    
    // 総件数
    const totalCount = await prisma.uIEvent.count({
      where: {
        createdAt: { gte: sevenDaysAgo }
      }
    });
    
    // 空のデータ構造を返す（後方互換性のため）
    const uiEventData: Record<string, Array<{
      eventName: string;
      eventCount: number;
      uniqueUsers: number;
      date: string;
    }>> = {};
    
    const uiEventSummaries: Record<string, {
      totalEvents: number;
      totalUniqueUsers: number;
      averageEventsPerDay: number;
      averageUsersPerDay: number;
    }> = {};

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

    // 過去7日間の日別登録者数を取得
    const dailyUserCounts: Array<{ date: string; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = getJSTDaysAgoStart(i);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      
      const count = await prisma.user.count({
        where: {
          deletedAt: null,
          createdAt: {
            gte: dayStart,
            lt: dayEnd
          }
        }
      });

      const dateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(dayStart);

      dailyUserCounts.push({
        date: dateStr,
        count
      });
    }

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
      // アクセス統計
      access: {
        totalPageViews: totalPageViews ?? 0,
        totalSessions: totalSessions ?? 0,
        uniqueVisitors: realtimeActiveUsers ?? 0,
        todayPageViews: todayPageViews ?? 0,
        todaySessions: todaySessions ?? 0,
        averageSessionDuration: averageSessionDuration ?? 0,
        dailyStats: dailyStats || [],
        dailyUserCounts: dailyUserCounts || [],
        topPages: [], // 将来の機能用
        // 将来の機能用データ
        hourlyStats: [],
        referrers: [],
        deviceStats: []
      },
      // UI操作分析データ
      uiEvents: {
        eventData: uiEventData,
        eventSummaries: uiEventSummaries,
        rawEvents: rawEvents.map(event => ({
          id: event.id,
          eventName: event.eventName,
          eventData: event.eventData,
          location: event.location,
          userId: event.userId,
          createdAt: event.createdAt.toISOString(),
          count: event.count
        })),
        totalCount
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

