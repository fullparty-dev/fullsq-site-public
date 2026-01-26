/**
 * 冷たいスタート問題分析スクリプト
 * 
 * 投稿の少なさとリテンションの関係を詳細に分析
 */

import dotenv from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

// .envファイルから環境変数を読み込む
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const prisma = createPrismaClient();

async function analyzeColdStartProblem() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  console.log('🔍 冷たいスタート問題の詳細分析\n');
  
  // 1. 投稿の状況を詳細に分析
  console.log('='.repeat(60));
  console.log('📝 投稿状況の詳細分析');
  console.log('='.repeat(60));
  
  // 過去7日間の投稿数
  const parties7Days = await prisma.party.count({
    where: {
      createdAt: { gte: sevenDaysAgo }
    }
  });
  
  // 過去30日間の投稿数
  const parties30Days = await prisma.party.count({
    where: {
      createdAt: { gte: thirtyDaysAgo }
    }
  });
  
  // 現在アクティブな投稿（未来の開始時刻で、open状態）
  const activeParties = await prisma.party.findMany({
    where: {
      partyStatus: 'open',
      startAt: { gte: now }
    },
    include: {
      members: {
        where: { leftAt: null }
      }
    },
    orderBy: {
      startAt: 'asc'
    }
  });
  
  // 過去24時間以内の投稿
  const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const partiesLast24h = await prisma.party.count({
    where: {
      createdAt: { gte: last24Hours }
    }
  });
  
  console.log(`過去24時間の投稿数: ${partiesLast24h}件`);
  console.log(`過去7日間の投稿数: ${parties7Days}件 (平均 ${(parties7Days / 7).toFixed(1)}件/日)`);
  console.log(`過去30日間の投稿数: ${parties30Days}件 (平均 ${(parties30Days / 30).toFixed(1)}件/日)`);
  console.log(`現在アクティブな投稿（未来の開始時刻）: ${activeParties.length}件\n`);
  
  if (activeParties.length > 0) {
    console.log('現在アクティブな投稿の詳細:');
    activeParties.forEach((party, idx) => {
      const timeUntilStart = Math.floor((party.startAt.getTime() - now.getTime()) / (1000 * 60));
      const hours = Math.floor(timeUntilStart / 60);
      const minutes = timeUntilStart % 60;
      console.log(`  ${idx + 1}. ${party.gameTitle} - ${party.type}`);
      console.log(`     開始時刻: ${party.startAt.toLocaleString('ja-JP')} (${hours}時間${minutes}分後)`);
      console.log(`     メンバー: ${party.members.length}/${party.maxMembers}人`);
      console.log(`     ステータス: ${party.recruitmentStatus}`);
    });
    console.log('');
  } else {
    console.log('⚠️  現在アクティブな投稿が0件です！\n');
  }
  
  // 2. 投稿がない時間帯を分析
  console.log('-'.repeat(60));
  console.log('⏰ 投稿の時間帯分析');
  console.log('-'.repeat(60));
  
  const allParties = await prisma.party.findMany({
    where: {
      createdAt: { gte: thirtyDaysAgo }
    },
    select: {
      createdAt: true,
      startAt: true,
      gameTitle: true
    }
  });
  
  // 時間帯別の投稿数（投稿作成時刻）
  const hourlyCounts: Record<number, number> = {};
  for (let i = 0; i < 24; i++) {
    hourlyCounts[i] = 0;
  }
  
  allParties.forEach(party => {
    const hour = party.createdAt.getHours();
    hourlyCounts[hour] = (hourlyCounts[hour] || 0) + 1;
  });
  
  console.log('時間帯別投稿数（投稿作成時刻）:');
  for (let i = 0; i < 24; i++) {
    const count = hourlyCounts[i] || 0;
    const bar = '█'.repeat(Math.floor(count / 2));
    console.log(`  ${String(i).padStart(2, '0')}時: ${String(count).padStart(3)}件 ${bar}`);
  }
  console.log('');
  
  // 3. ユーザーの行動パターン分析
  console.log('-'.repeat(60));
  console.log('👥 ユーザー行動パターン分析');
  console.log('-'.repeat(60));
  
  // 投稿を作成したユーザーの特徴
  const partyCreators = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdParties: { some: {} }
    },
    include: {
      account: true,
      createdParties: {
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    }
  });
  
  // 投稿を作成していないユーザーの特徴
  const nonCreators = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdParties: { none: {} }
    },
    include: {
      account: true
    }
  });
  
  console.log(`投稿作成者: ${partyCreators.length}人`);
  console.log(`非作成者: ${nonCreators.length}人\n`);
  
  // 投稿作成者の最終ログイン状況
  const activeCreators = partyCreators.filter(u => 
    u.account?.lastLoginAt && 
    new Date(u.account.lastLoginAt) >= sevenDaysAgo
  ).length;
  
  console.log(`投稿作成者のうち、過去7日間にアクティブ: ${activeCreators}人 (${(activeCreators / partyCreators.length * 100).toFixed(1)}%)`);
  
  // 非作成者の最終ログイン状況
  const activeNonCreators = nonCreators.filter(u => 
    u.account?.lastLoginAt && 
    new Date(u.account.lastLoginAt) >= sevenDaysAgo
  ).length;
  
  console.log(`非作成者のうち、過去7日間にアクティブ: ${activeNonCreators}人 (${(activeNonCreators / nonCreators.length * 100).toFixed(1)}%)\n`);
  
  // 4. 新規ユーザーの初回行動
  console.log('-'.repeat(60));
  console.log('🆕 新規ユーザーの初回行動分析');
  console.log('-'.repeat(60));
  
  const newUsers30Days = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdAt: { gte: thirtyDaysAgo }
    },
    include: {
      createdParties: {
        orderBy: { createdAt: 'asc' },
        take: 1
      },
      account: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
  
  // 初回投稿までの時間を分析
  const timeToFirstPost: number[] = [];
  newUsers30Days.forEach(user => {
    if (user.createdParties.length > 0) {
      const firstParty = user.createdParties[0];
      if (firstParty) {
        const timeDiff = firstParty.createdAt.getTime() - user.createdAt.getTime();
        const hours = timeDiff / (1000 * 60 * 60);
        timeToFirstPost.push(hours);
      }
    }
  });
  
  if (timeToFirstPost.length > 0) {
    const avgTime = timeToFirstPost.reduce((a, b) => a + b, 0) / timeToFirstPost.length;
    const minTime = Math.min(...timeToFirstPost);
    const maxTime = Math.max(...timeToFirstPost);
    console.log(`初回投稿までの平均時間: ${avgTime.toFixed(1)}時間`);
    console.log(`最短: ${minTime.toFixed(1)}時間`);
    console.log(`最長: ${maxTime.toFixed(1)}時間`);
  } else {
    console.log('初回投稿を行った新規ユーザーがいません');
  }
  
  const postedNewUsers = newUsers30Days.filter(u => u.createdParties.length > 0).length;
  const notPostedNewUsers = newUsers30Days.length - postedNewUsers;
  
  console.log(`新規ユーザーで投稿した: ${postedNewUsers}人`);
  console.log(`新規ユーザーで投稿していない: ${notPostedNewUsers}人 (${(notPostedNewUsers / newUsers30Days.length * 100).toFixed(1)}%)\n`);
  
  // 5. リテンションと投稿の関係
  console.log('-'.repeat(60));
  console.log('🔗 リテンションと投稿の関係');
  console.log('-'.repeat(60));
  
  // 投稿を作成したユーザーのリテンション
  const creatorsWithRetention = partyCreators.map(user => {
    const daysSinceRegistration = Math.floor(
      (now.getTime() - user.createdAt.getTime()) / (24 * 60 * 60 * 1000)
    );
    const daysSinceLastLogin = user.account?.lastLoginAt 
      ? Math.floor((now.getTime() - new Date(user.account.lastLoginAt).getTime()) / (24 * 60 * 60 * 1000))
      : null;
    
    return {
      daysSinceRegistration,
      daysSinceLastLogin,
      hasReturned: daysSinceLastLogin !== null && daysSinceLastLogin <= 7
    };
  });
  
  const creatorsRetention = creatorsWithRetention.filter(c => c.hasReturned).length;
  console.log(`投稿作成者の7日後リテンション: ${creatorsRetention}人 / ${partyCreators.length}人 (${(creatorsRetention / partyCreators.length * 100).toFixed(1)}%)`);
  
  // 投稿を作成していないユーザーのリテンション
  const nonCreatorsWithRetention = nonCreators.map(user => {
    const daysSinceRegistration = Math.floor(
      (now.getTime() - user.createdAt.getTime()) / (24 * 60 * 60 * 1000)
    );
    const daysSinceLastLogin = user.account?.lastLoginAt 
      ? Math.floor((now.getTime() - new Date(user.account.lastLoginAt).getTime()) / (24 * 60 * 60 * 1000))
      : null;
    
    return {
      daysSinceRegistration,
      daysSinceLastLogin,
      hasReturned: daysSinceLastLogin !== null && daysSinceLastLogin <= 7
    };
  });
  
  const nonCreatorsRetention = nonCreatorsWithRetention.filter(c => c.hasReturned).length;
  console.log(`非作成者の7日後リテンション: ${nonCreatorsRetention}人 / ${nonCreators.length}人 (${(nonCreatorsRetention / nonCreators.length * 100).toFixed(1)}%)\n`);
  
  // 6. 推奨アクション
  console.log('='.repeat(60));
  console.log('💡 冷たいスタート問題への推奨アクション');
  console.log('='.repeat(60));
  console.log('');
  
  if (activeParties.length === 0) {
    console.log('🚨 緊急: 現在アクティブな投稿が0件です');
    console.log('    → ユーザーが来ても「空っぽ」と感じて離脱します\n');
  }
  
  if (partiesLast24h === 0) {
    console.log('⚠️  過去24時間、投稿が0件です');
    console.log('    → 常時アクティブな投稿がないと、ユーザーが戻ってくる理由がありません\n');
  }
  
  console.log('📌 推奨施策（同時進行が必要）:');
  console.log('');
  console.log('1. 【ユーザー獲得】次のYouTuber案件を検討');
  console.log('   → 投稿がない問題を解決するには、まずユーザー数を増やす必要があります');
  console.log('   → ただし、投稿を促す仕組みと同時に実施する必要があります\n');
  
  console.log('2. 【投稿促進】投稿を促す仕組み');
  console.log('   → 投稿ボタンを目立たせる（ホーム画面の中央など）');
  console.log('   → 「あなたの投稿を待っている人がいます」などのメッセージ');
  console.log('   → 投稿リマインド通知（登録後24時間、72時間など）');
  console.log('   → 投稿インセンティブ（投稿するとポイント、バッジなど）\n');
  
  console.log('3. 【価値提供】投稿がなくても価値を感じられる仕組み');
  console.log('   → SoloSqマッチングをより目立たせる（既に78.9%の成功率）');
  console.log('   → 「今すぐマッチング」ボタンをホーム画面に大きく配置');
  console.log('   → 投稿待ちリスト機能（「投稿があったら通知」）\n');
  
  console.log('4. 【コミュニティ形成】初期ユーザーのエンゲージメント強化');
  console.log('   → 投稿作成者への感謝メッセージ');
  console.log('   → アクティブユーザーへの特別なバッジや権限');
  console.log('   → コミュニティリーダーの育成\n');
  
  console.log('5. 【タイミング最適化】投稿が集まる時間帯の特定と促進');
  const topHours = Object.entries(hourlyCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([hour]) => `${hour}時`);
  console.log(`   → 投稿が多い時間帯: ${topHours.join(', ')}`);
  console.log('   → この時間帯に「投稿してみませんか？」とプッシュ通知\n');
  
  console.log('='.repeat(60));
  console.log('結論: これは「鶏と卵」問題ですが、両方を同時に動かす必要があります');
  console.log('     ユーザー獲得と投稿促進を同時に行うことで、冷たいスタートを乗り越えられます');
  console.log('='.repeat(60));
}

async function main() {
  try {
    await analyzeColdStartProblem();
  } catch (error) {
    console.error('エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();

