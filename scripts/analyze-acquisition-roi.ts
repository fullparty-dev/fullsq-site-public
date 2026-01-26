/**
 * ユーザー獲得チャネルの費用対効果分析スクリプト
 * 
 * 各チャネルごとの獲得数、コスト、ROIを計算
 */

import dotenv from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

// .envファイルから環境変数を読み込む
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const prisma = createPrismaClient();

interface ChannelMetrics {
  channel: string;
  newUsers: number;
  activeUsers7Days: number;
  activeUsers30Days: number;
  partyCreators: number;
  partyParticipants: number;
  retention1Day: number;
  retention7Day: number;
  totalCost: number;
  costPerUser: number;
  costPerActiveUser: number;
  roi: number; // ROI = (価値 - コスト) / コスト * 100
}

// チャネル別のコスト設定（実際のコストを入力してください）
const CHANNEL_COSTS: Record<string, { monthly: number; perUser?: number }> = {
  'referral': { monthly: 0 }, // 無料
  'youtuber': { monthly: 0, perUser: 200 }, // 仮: 1ユーザーあたり200円
  'discord': { monthly: 0 }, // 無料（時間コストは計算外）
  'twitter': { monthly: 0 }, // 無料（時間コストは計算外）
  'reddit': { monthly: 0 }, // 無料
  'organic': { monthly: 0 }, // 自然流入
  'direct': { monthly: 0 }, // 直接アクセス
};

// ユーザー1人の価値（仮設定、実際の値に置き換えてください）
const USER_LIFETIME_VALUE = 100; // 1ユーザーあたり100円の価値と仮定

async function analyzeAcquisitionROI() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  console.log('💰 ユーザー獲得チャネルの費用対効果分析\n');
  console.log('='.repeat(70));
  
  // 1. 招待コード経由のユーザー（リファラル）を分析
  const referralUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      usedInviteCode: { not: null }
    },
    include: {
      account: true,
      createdParties: true,
      partyMembers: {
        where: { leftAt: null }
      }
    }
  });
  
  // 2. 招待コードを使っていないユーザー（その他のチャネル）
  const nonReferralUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      usedInviteCode: null
    },
    include: {
      account: true,
      createdParties: true,
      partyMembers: {
        where: { leftAt: null }
      }
    }
  });
  
  // 3. チャネルごとに集計
  const channels: Record<string, typeof referralUsers> = {
    'referral': referralUsers,
    'other': nonReferralUsers
  };
  
  const channelMetrics: ChannelMetrics[] = [];
  
  for (const [channelName, users] of Object.entries(channels)) {
    // 期間内の新規ユーザー
    const newUsers = users.filter(u => new Date(u.createdAt) >= thirtyDaysAgo);
    
    // アクティブユーザー
    const active7Days = users.filter(u => 
      u.account?.lastLoginAt && 
      new Date(u.account.lastLoginAt) >= sevenDaysAgo
    );
    
    const active30Days = users.filter(u => 
      u.account?.lastLoginAt && 
      new Date(u.account.lastLoginAt) >= thirtyDaysAgo
    );
    
    // パーティ作成者
    const partyCreators = users.filter(u => u.createdParties.length > 0);
    
    // パーティ参加者
    const partyParticipants = users.filter(u => u.partyMembers.length > 0);
    
    // リテンション計算
    const usersWithRetention1 = users.filter(u => {
      const daysSinceReg = Math.floor((now.getTime() - u.createdAt.getTime()) / (24 * 60 * 60 * 1000));
      if (daysSinceReg < 1) return false;
      const daysSinceLogin = u.account?.lastLoginAt 
        ? Math.floor((now.getTime() - new Date(u.account.lastLoginAt).getTime()) / (24 * 60 * 60 * 1000))
        : null;
      return daysSinceLogin !== null && daysSinceLogin <= 1;
    });
    
    const usersWithRetention7 = users.filter(u => {
      const daysSinceReg = Math.floor((now.getTime() - u.createdAt.getTime()) / (24 * 60 * 60 * 1000));
      if (daysSinceReg < 7) return false;
      const daysSinceLogin = u.account?.lastLoginAt 
        ? Math.floor((now.getTime() - new Date(u.account.lastLoginAt).getTime()) / (24 * 60 * 60 * 1000))
        : null;
      return daysSinceLogin !== null && daysSinceLogin <= 7;
    });
    
    const retention1Day = users.filter(u => {
      const daysSinceReg = Math.floor((now.getTime() - u.createdAt.getTime()) / (24 * 60 * 60 * 1000));
      return daysSinceReg >= 1;
    }).length;
    
    const retention7Day = users.filter(u => {
      const daysSinceReg = Math.floor((now.getTime() - u.createdAt.getTime()) / (24 * 60 * 60 * 1000));
      return daysSinceReg >= 7;
    }).length;
    
    // コスト計算
    const costConfig = CHANNEL_COSTS[channelName] || { monthly: 0 };
    const totalCost = costConfig.perUser 
      ? users.length * costConfig.perUser + costConfig.monthly
      : costConfig.monthly;
    
    const costPerUser = users.length > 0 ? totalCost / users.length : 0;
    const costPerActiveUser = active30Days.length > 0 ? totalCost / active30Days.length : 0;
    
    // ROI計算（簡易版: ユーザー価値 - コスト）
    const totalValue = users.length * USER_LIFETIME_VALUE;
    const roi = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0;
    
    channelMetrics.push({
      channel: channelName === 'referral' ? 'リファラル（招待コード）' : 'その他',
      newUsers: newUsers.length,
      activeUsers7Days: active7Days.length,
      activeUsers30Days: active30Days.length,
      partyCreators: partyCreators.length,
      partyParticipants: partyParticipants.length,
      retention1Day: retention1Day > 0 ? (usersWithRetention1.length / retention1Day) * 100 : 0,
      retention7Day: retention7Day > 0 ? (usersWithRetention7.length / retention7Day) * 100 : 0,
      totalCost,
      costPerUser,
      costPerActiveUser,
      roi
    });
  }
  
  // 4. 結果表示
  console.log('\n📊 チャネル別ユーザー獲得指標');
  console.log('-'.repeat(70));
  console.log(String('チャネル').padEnd(20) + 
              String('新規').padStart(8) +
              String('アクティブ7日').padStart(12) +
              String('アクティブ30日').padStart(14) +
              String('作成者').padStart(8) +
              String('リテンション7日').padStart(16));
  
  for (const metric of channelMetrics) {
    console.log(
      String(metric.channel).padEnd(20) +
      String(metric.newUsers).padStart(8) +
      String(metric.activeUsers7Days).padStart(12) +
      String(metric.activeUsers30Days).padStart(14) +
      String(metric.partyCreators).padStart(8) +
      String(`${metric.retention7Day.toFixed(1)}%`).padStart(16)
    );
  }
  
  console.log('\n💰 費用対効果分析');
  console.log('-'.repeat(70));
  console.log(String('チャネル').padEnd(20) +
              String('総コスト').padStart(12) +
              String('ユーザー単価').padStart(14) +
              String('アクティブ単価').padStart(16) +
              String('ROI').padStart(10));
  
  for (const metric of channelMetrics) {
    const costStr = metric.totalCost === 0 ? '無料' : `¥${metric.totalCost.toLocaleString()}`;
    const userCostStr = metric.costPerUser === 0 ? '無料' : `¥${metric.costPerUser.toFixed(0)}`;
    const activeCostStr = metric.costPerActiveUser === 0 ? '無料' : `¥${metric.costPerActiveUser.toFixed(0)}`;
    const roiStr = `${metric.roi > 0 ? '+' : ''}${metric.roi.toFixed(1)}%`;
    
    console.log(
      String(metric.channel).padEnd(20) +
      String(costStr).padStart(12) +
      String(userCostStr).padStart(14) +
      String(activeCostStr).padStart(16) +
      String(roiStr).padStart(10)
    );
  }
  
  // 5. 推奨事項
  console.log('\n💡 推奨事項');
  console.log('-'.repeat(70));
  
  const referralMetric = channelMetrics.find(m => m.channel.includes('リファラル'));
  const otherMetric = channelMetrics.find(m => m.channel === 'その他');
  
  if (referralMetric && otherMetric) {
    if (referralMetric.retention7Day > otherMetric.retention7Day) {
      console.log('✅ リファラルチャネルのリテンション率が高い');
      console.log(`   → リファラルプログラムの強化を推奨`);
    }
    
    if (referralMetric.costPerUser < otherMetric.costPerUser) {
      console.log('✅ リファラルチャネルのコストが低い（無料）');
      console.log(`   → リファラル獲得を優先すべき`);
    }
    
    if (referralMetric.roi > otherMetric.roi) {
      console.log('✅ リファラルチャネルのROIが高い');
      console.log(`   → リファラル施策に投資を集中すべき`);
    }
  }
  
  console.log('\n📝 注意事項');
  console.log('-'.repeat(70));
  console.log('1. コスト設定はスクリプト内の CHANNEL_COSTS を編集してください');
  console.log('2. ユーザー価値は USER_LIFETIME_VALUE で設定（現在: 100円）');
  console.log('3. UTMパラメータのトラッキングが実装されると、より詳細な分析が可能です');
  console.log('4. 実際のコスト（時間コスト含む）を考慮して調整してください');
  
  console.log('\n' + '='.repeat(70));
}

async function main() {
  try {
    await analyzeAcquisitionROI();
  } catch (error) {
    console.error('エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();













