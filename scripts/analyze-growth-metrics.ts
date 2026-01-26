/**
 * 成長指標分析スクリプト
 * 
 * ユーザーのエンゲージメント、リテンション、パーティ作成・参加率などを分析
 */

import dotenv from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

// .envファイルから環境変数を読み込む
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const prisma = createPrismaClient();

interface GrowthMetrics {
  // ユーザー基本統計
  totalUsers: number;
  activeUsers7Days: number;
  activeUsers30Days: number;
  newUsers7Days: number;
  newUsers30Days: number;
  
  // リテンション分析
  retention: {
    day1: number;
    day7: number;
    day30: number;
  };
  
  // エンゲージメント
  engagement: {
    partyCreators: number;
    partyCreatorsRate: number;
    partyJoiners: number;
    partyJoinersRate: number;
    activePartiesRatio: number;
  };
  
  // パーティ分析
  parties: {
    total: number;
    established: number;
    establishmentRate: number;
    open: number;
    avgMembersPerParty: number;
    games: Array<{ game: string; count: number; established: number }>;
  };
  
  // SoloSq分析
  solosq: {
    totalQueues: number;
    matched: number;
    expired: number;
    cancelled: number;
    matchRate: number;
    avgWaitTime: number;
  };
  
  // 離脱ポイント分析
  dropoff: {
    registeredButNoParty: number;
    createdPartyButNeverJoined: number;
    joinedQueueButExpired: number;
  };
  
  // 時系列分析
  timeline: {
    dailyUsers: Array<{ date: string; new: number; active: number }>;
    dailyParties: Array<{ date: string; created: number; established: number }>;
  };
}

async function getGrowthMetrics(): Promise<GrowthMetrics> {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  // 1. ユーザー基本統計
  const totalUsers = await prisma.user.count({
    where: { deletedAt: null }
  });
  
  const activeUsers7Days = await prisma.userAccount.count({
    where: {
      lastLoginAt: { gte: sevenDaysAgo }
    }
  });
  
  const activeUsers30Days = await prisma.userAccount.count({
    where: {
      lastLoginAt: { gte: thirtyDaysAgo }
    }
  });
  
  const newUsers7Days = await prisma.user.count({
    where: {
      deletedAt: null,
      createdAt: { gte: sevenDaysAgo }
    }
  });
  
  const newUsers30Days = await prisma.user.count({
    where: {
      deletedAt: null,
      createdAt: { gte: thirtyDaysAgo }
    }
  });
  
  // 2. リテンション分析
  const retentionDay1: number[] = [];
  const retentionDay7: number[] = [];
  const retentionDay30: number[] = [];
  
  // 過去30日間の登録ユーザーごとにリテンションを計算
  const recentUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdAt: { gte: thirtyDaysAgo }
    },
    include: {
      account: true
    }
  });
  
  for (const user of recentUsers) {
    if (!user.account?.lastLoginAt) continue;
    
    const daysSinceRegistration = Math.floor(
      (now.getTime() - user.createdAt.getTime()) / (24 * 60 * 60 * 1000)
    );
    const daysSinceLastLogin = Math.floor(
      (now.getTime() - user.account.lastLoginAt.getTime()) / (24 * 60 * 60 * 1000)
    );
    
    // 登録から1日経過したユーザー
    if (daysSinceRegistration >= 1) {
      retentionDay1.push(daysSinceLastLogin <= 1 ? 1 : 0);
    }
    
    // 登録から7日経過したユーザー
    if (daysSinceRegistration >= 7) {
      retentionDay7.push(daysSinceLastLogin <= 7 ? 1 : 0);
    }
    
    // 登録から30日経過したユーザー
    if (daysSinceRegistration >= 30) {
      retentionDay30.push(daysSinceLastLogin <= 30 ? 1 : 0);
    }
  }
  
  const day1Rate = retentionDay1.length > 0 
    ? (retentionDay1.reduce((a, b) => a + b, 0) / retentionDay1.length) * 100 
    : 0;
  const day7Rate = retentionDay7.length > 0 
    ? (retentionDay7.reduce((a, b) => a + b, 0) / retentionDay7.length) * 100 
    : 0;
  const day30Rate = retentionDay30.length > 0 
    ? (retentionDay30.reduce((a, b) => a + b, 0) / retentionDay30.length) * 100 
    : 0;
  
  // 3. エンゲージメント分析
  const partyCreators = await prisma.user.count({
    where: {
      deletedAt: null,
      createdParties: { some: {} }
    }
  });
  
  const partyJoiners = await prisma.user.count({
    where: {
      deletedAt: null,
      partyMembers: { some: { leftAt: null } }
    }
  });
  
  // 4. パーティ分析
  const totalParties = await prisma.party.count();
  const establishedParties = await prisma.party.count({
    where: { hasBeenEstablished: true }
  });
  const openParties = await prisma.party.count({
    where: { partyStatus: 'open' }
  });
  
  // 平均メンバー数
  const partiesWithMembers = await prisma.party.findMany({
    include: {
      members: {
        where: { leftAt: null }
      }
    }
  });
  
  const avgMembersPerParty = partiesWithMembers.length > 0
    ? partiesWithMembers.reduce((sum, p) => sum + p.members.length, 0) / partiesWithMembers.length
    : 0;
  
  // ゲーム別統計
  const partyByGame = await prisma.party.groupBy({
    by: ['gameTitle'],
    _count: true,
    orderBy: { _count: { gameTitle: 'desc' } }
  });
  
  const establishedByGame = await prisma.party.groupBy({
    by: ['gameTitle'],
    where: { hasBeenEstablished: true },
    _count: true
  });
  
  const establishedByGameMap = new Map(
    establishedByGame.map(g => [g.gameTitle, g._count])
  );
  
  const games = partyByGame.map(g => ({
    game: g.gameTitle,
    count: g._count,
    established: establishedByGameMap.get(g.gameTitle) || 0
  }));
  
  // 5. SoloSq分析
  const totalQueues = await prisma.soloSqMatchQueue.count();
  const matchedQueues = await prisma.soloSqMatchQueue.count({
    where: { status: 'matched' }
  });
  const expiredQueues = await prisma.soloSqMatchQueue.count({
    where: { status: 'expired' }
  });
  const cancelledQueues = await prisma.soloSqMatchQueue.count({
    where: { status: 'cancelled' }
  });
  
  // 平均待機時間（マッチしたもの）
  const matchedQueuesWithTimes = await prisma.soloSqMatchQueue.findMany({
    where: {
      status: 'matched'
    },
    select: {
      createdAt: true,
      updatedAt: true
    }
  });
  
  const avgWaitTime = matchedQueuesWithTimes.length > 0
    ? matchedQueuesWithTimes.reduce((sum, q) => {
        if (q.updatedAt) {
          return sum + (q.updatedAt.getTime() - q.createdAt.getTime());
        }
        return sum;
      }, 0) / matchedQueuesWithTimes.length / 1000 / 60 // 分単位
    : 0;
  
  // 6. 離脱ポイント分析
  const registeredButNoParty = await prisma.user.count({
    where: {
      deletedAt: null,
      createdParties: { none: {} }
    }
  });
  
  const createdPartyButNeverJoined = await prisma.user.count({
    where: {
      deletedAt: null,
      createdParties: { some: {} },
      partyMembers: { none: {} }
    }
  });
  
  const joinedQueueButExpired = expiredQueues;
  
  // 7. 時系列分析（過去30日間の日別データ）
  const dailyUsers: Array<{ date: string; new: number; active: number }> = [];
  const dailyParties: Array<{ date: string; created: number; established: number }> = [];
  
  for (let i = 29; i >= 0; i--) {
    const dayStart = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    
    const dateStr = dayStart.toISOString().split('T')[0]!;
    
    // 日別新規ユーザー
    const newUsers = await prisma.user.count({
      where: {
        deletedAt: null,
        createdAt: { gte: dayStart, lt: dayEnd }
      }
    });
    
    // 日別アクティブユーザー
    const activeUsers = await prisma.userAccount.count({
      where: {
        lastLoginAt: { gte: dayStart, lt: dayEnd }
      }
    });
    
    // 日別パーティ作成数
    const createdParties = await prisma.party.count({
      where: {
        createdAt: { gte: dayStart, lt: dayEnd }
      }
    });
    
    // 日別パーティ成立数
    const establishedParties = await prisma.party.count({
      where: {
        hasBeenEstablished: true,
        establishedAt: { gte: dayStart, lt: dayEnd }
      }
    });
    
    dailyUsers.push({
      date: dateStr,
      new: newUsers,
      active: activeUsers
    });
    
    dailyParties.push({
      date: dateStr,
      created: createdParties,
      established: establishedParties
    });
  }
  
  return {
    totalUsers,
    activeUsers7Days,
    activeUsers30Days,
    newUsers7Days,
    newUsers30Days,
    retention: {
      day1: day1Rate,
      day7: day7Rate,
      day30: day30Rate
    },
    engagement: {
      partyCreators,
      partyCreatorsRate: totalUsers > 0 ? (partyCreators / totalUsers) * 100 : 0,
      partyJoiners,
      partyJoinersRate: totalUsers > 0 ? (partyJoiners / totalUsers) * 100 : 0,
      activePartiesRatio: totalParties > 0 ? (openParties / totalParties) * 100 : 0
    },
    parties: {
      total: totalParties,
      established: establishedParties,
      establishmentRate: totalParties > 0 ? (establishedParties / totalParties) * 100 : 0,
      open: openParties,
      avgMembersPerParty: Math.round(avgMembersPerParty * 10) / 10,
      games
    },
    solosq: {
      totalQueues,
      matched: matchedQueues,
      expired: expiredQueues,
      cancelled: cancelledQueues,
      matchRate: totalQueues > 0 ? (matchedQueues / totalQueues) * 100 : 0,
      avgWaitTime: Math.round(avgWaitTime * 10) / 10
    },
    dropoff: {
      registeredButNoParty,
      createdPartyButNeverJoined,
      joinedQueueButExpired
    },
    timeline: {
      dailyUsers,
      dailyParties
    }
  };
}

async function main() {
  console.log('📊 成長指標分析を開始します...\n');
  
  try {
    const metrics = await getGrowthMetrics();
    
    console.log('='.repeat(60));
    console.log('📈 成長指標レポート');
    console.log('='.repeat(60));
    console.log('');
    
    // ユーザー基本統計
    console.log('👥 ユーザー基本統計');
    console.log('-'.repeat(60));
    console.log(`総ユーザー数: ${metrics.totalUsers}人`);
    console.log(`過去7日間のアクティブユーザー: ${metrics.activeUsers7Days}人 (${(metrics.activeUsers7Days / metrics.totalUsers * 100).toFixed(1)}%)`);
    console.log(`過去30日間のアクティブユーザー: ${metrics.activeUsers30Days}人 (${(metrics.activeUsers30Days / metrics.totalUsers * 100).toFixed(1)}%)`);
    console.log(`過去7日間の新規ユーザー: ${metrics.newUsers7Days}人`);
    console.log(`過去30日間の新規ユーザー: ${metrics.newUsers30Days}人`);
    console.log('');
    
    // リテンション
    console.log('📅 リテンション率');
    console.log('-'.repeat(60));
    console.log(`1日後リテンション: ${metrics.retention.day1.toFixed(1)}%`);
    console.log(`7日後リテンション: ${metrics.retention.day7.toFixed(1)}%`);
    console.log(`30日後リテンション: ${metrics.retention.day30.toFixed(1)}%`);
    console.log('');
    
    // エンゲージメント
    console.log('🎯 エンゲージメント');
    console.log('-'.repeat(60));
    console.log(`パーティ作成者: ${metrics.engagement.partyCreators}人 (${metrics.engagement.partyCreatorsRate.toFixed(1)}%)`);
    console.log(`パーティ参加者: ${metrics.engagement.partyJoiners}人 (${metrics.engagement.partyJoinersRate.toFixed(1)}%)`);
    console.log(`アクティブパーティ比率: ${metrics.engagement.activePartiesRatio.toFixed(1)}%`);
    console.log('');
    
    // パーティ分析
    console.log('🎮 パーティ分析');
    console.log('-'.repeat(60));
    console.log(`総パーティ数: ${metrics.parties.total}`);
    console.log(`成立パーティ数: ${metrics.parties.established}`);
    console.log(`成立率: ${metrics.parties.establishmentRate.toFixed(1)}%`);
    console.log(`現在開いているパーティ: ${metrics.parties.open}`);
    console.log(`平均メンバー数: ${metrics.parties.avgMembersPerParty}人`);
    console.log('');
    console.log('ゲーム別統計:');
    metrics.parties.games.forEach(game => {
      const establishedRate = game.count > 0 ? (game.established / game.count * 100).toFixed(1) : '0.0';
      console.log(`  ${game.game}: ${game.count}パーティ (成立: ${game.established}, ${establishedRate}%)`);
    });
    console.log('');
    
    // SoloSq分析
    console.log('🔍 SoloSq分析');
    console.log('-'.repeat(60));
    console.log(`総キュー数: ${metrics.solosq.totalQueues}`);
    console.log(`マッチ成立: ${metrics.solosq.matched} (${metrics.solosq.matchRate.toFixed(1)}%)`);
    console.log(`期限切れ: ${metrics.solosq.expired}`);
    console.log(`キャンセル: ${metrics.solosq.cancelled}`);
    console.log(`平均待機時間: ${metrics.solosq.avgWaitTime}分`);
    console.log('');
    
    // 離脱ポイント
    console.log('⚠️  離脱ポイント分析');
    console.log('-'.repeat(60));
    console.log(`登録したがパーティを作成していない: ${metrics.dropoff.registeredButNoParty}人 (${(metrics.dropoff.registeredButNoParty / metrics.totalUsers * 100).toFixed(1)}%)`);
    console.log(`パーティ作成したが参加したことがない: ${metrics.dropoff.createdPartyButNeverJoined}人`);
    console.log(`SoloSqキューに参加したが期限切れ: ${metrics.dropoff.joinedQueueButExpired}件`);
    console.log('');
    
    // 推奨アクション
    console.log('💡 推奨アクション');
    console.log('-'.repeat(60));
    
    if (metrics.retention.day1 < 30) {
      console.log('⚠️  1日後リテンションが低い (30%未満)');
      console.log('   → オンボーディング改善が必要かもしれません');
    }
    
    if (metrics.engagement.partyCreatorsRate < 20) {
      console.log('⚠️  パーティ作成率が低い (20%未満)');
      console.log('   → パーティ作成のハードルを下げる工夫が必要です');
    }
    
    if (metrics.parties.establishmentRate < 50) {
      console.log('⚠️  パーティ成立率が低い (50%未満)');
      console.log('   → マッチング機能やユーザー数の増加が必要です');
    }
    
    if (metrics.solosq.matchRate < 50 && metrics.solosq.totalQueues > 0) {
      console.log('⚠️  SoloSqマッチング成功率が低い (50%未満)');
      console.log('   → 待機時間の調整やユーザー数の増加が必要です');
    }
    
    if (metrics.activeUsers7Days / metrics.totalUsers < 0.2) {
      console.log('⚠️  アクティブ率が低い (20%未満)');
      console.log('   → リエンゲージメント施策や通知機能の強化が必要です');
    }
    
    // 時系列データ（簡易表示）
    console.log('');
    console.log('📊 過去7日間のトレンド');
    console.log('-'.repeat(60));
    const recent7Days = metrics.timeline.dailyUsers.slice(-7);
    recent7Days.forEach(day => {
      const parties = metrics.timeline.dailyParties.find(p => p.date === day.date);
      console.log(`${day.date}: 新規${day.new}人, アクティブ${day.active}人, パーティ作成${parties?.created || 0}件, 成立${parties?.established || 0}件`);
    });
    
    console.log('');
    console.log('='.repeat(60));
    console.log('分析完了！');
    console.log('='.repeat(60));
    
  } catch (error) {
    console.error('エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();

