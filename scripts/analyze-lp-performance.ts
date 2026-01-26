/**
 * LP（ランディングページ）パフォーマンス分析スクリプト
 * 
 * LPのスクロール深度、CTAクリック、離脱率などを分析
 */

import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// GA4からデータを取得する関数（一旦コメントアウト - パスエイリアスの問題）
// import { fetchMultipleUIEventData } from '../src/lib/ga4';

// .envファイルから環境変数を読み込む
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

import { createPrismaClient } from './create-prisma-client';
const prisma = createPrismaClient();

interface LPPerformanceMetrics {
  // 基本統計
  totalVisits: number;
  uniqueVisitors: number;
  timeRange: {
    startDate: string;
    endDate: string;
  };
  
  // スクロール深度分析
  scrollDepth: {
    depth25: number;
    depth50: number;
    depth75: number;
    depth100: number;
    depth25Rate: number;
    depth50Rate: number;
    depth75Rate: number;
    depth100Rate: number;
  };
  
  // CTAクリック分析
  ctaClicks: {
    loginButton: number;
    searchButton: number;
    discordButton: number;
    totalClicks: number;
    clickRate: number; // 訪問に対するクリック率
    ga4ButtonClicks: number; // GA4からのボタンクリック数
    ga4LinkClicks: number; // GA4からのリンククリック数
    ga4TotalClicks: number; // GA4からの合計クリック数
  };
  
  // カルーセル分析
  carousel: {
    totalSwipes: number;
    leftSwipes: number;
    rightSwipes: number;
    avgSwipesPerVisit: number;
  };
  
  // 離脱分析
  bounce: {
    bounced: number; // スクロールなしで離脱
    bounceRate: number;
  };
  
  // デバイス別分析
  deviceBreakdown: {
    mobile: number;
    desktop: number;
    tablet: number;
    mobileRate: number;
  };
  
  // 時系列分析（日別）
  dailyMetrics: Array<{
    date: string;
    visits: number;
    uniqueVisitors: number;
    scrollDepth25: number;
    scrollDepth50: number;
    scrollDepth75: number;
    scrollDepth100: number;
    ctaClicks: number;
  }>;
}

// ユーザーエージェントからデバイスを判定
function detectDevice(userAgent: string | null): 'mobile' | 'desktop' | 'tablet' | 'unknown' {
  if (!userAgent) return 'unknown';
  
  const ua = userAgent.toLowerCase();
  
  if (/tablet|ipad|playbook|silk/.test(ua)) {
    return 'tablet';
  }
  
  if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/.test(ua)) {
    return 'mobile';
  }
  
  return 'desktop';
}

async function analyzeLPPerformance(days: number = 30): Promise<LPPerformanceMetrics> {
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const startDateStr = startDate.toISOString().split('T')[0]!;
  const endDateStr = now.toISOString().split('T')[0]!;
  
  console.log('🔍 LPパフォーマンス分析を開始します...\n');
  console.log(`分析期間: ${startDateStr} ～ ${endDateStr} (${days}日間)\n`);
  
  // DBからLPページ（/）のイベントを取得
  const lpEvents = await prisma.uIEvent.findMany({
    where: {
      location: '/',
      createdAt: { gte: startDate }
    },
    orderBy: {
      createdAt: 'asc'
    }
  });
  
  console.log(`📊 DBから取得したイベント数: ${lpEvents.length}件`);
  
  // GA4からもイベントデータを取得（一旦コメントアウト）
  // console.log('📊 GA4からデータを取得中...\n');
  // const ga4Events = await fetchMultipleUIEventData([
  //   'ui_scroll_depth',
  //   'ui_button_click',
  //   'ui_link_click',
  //   'ui_carousel_swipe'
  // ], startDateStr, endDateStr);
  // console.log(`✅ GA4からイベントデータを取得完了\n`);
  
  // 一時的に空のデータ構造を設定（GA4データ取得は後で追加）
  interface GA4EventData {
    eventCount: number;
    uniqueUsers: number;
    date: string;
  }
  const ga4Events: Record<string, GA4EventData[]> = {
    'ui_button_click': [],
    'ui_link_click': [],
    'ui_scroll_depth': [],
    'ui_carousel_swipe': []
  };
  
  // 1. 基本統計（ユニークビジター数）
  const uniqueUserIds = new Set<string>();
  const uniqueIPs = new Set<string>();
  
  lpEvents.forEach(event => {
    if (event.userId) {
      uniqueUserIds.add(event.userId);
    }
    if (event.ipAddress) {
      uniqueIPs.add(event.ipAddress);
    }
  });
  
  // ページビューイベントまたは最初のイベントでビジットをカウント
  const visits = uniqueIPs.size;
  const uniqueVisitors = uniqueUserIds.size || uniqueIPs.size;
  
  // 2. スクロール深度分析
  const scrollEvents = lpEvents.filter(e => e.eventName === 'ui_scroll_depth');
  const scrollDepth25 = scrollEvents.filter(e => {
    const data = e.eventData as { depth?: number };
    return data.depth === 25;
  }).length;
  const scrollDepth50 = scrollEvents.filter(e => {
    const data = e.eventData as { depth?: number };
    return data.depth === 50;
  }).length;
  const scrollDepth75 = scrollEvents.filter(e => {
    const data = e.eventData as { depth?: number };
    return data.depth === 75;
  }).length;
  const scrollDepth100 = scrollEvents.filter(e => {
    const data = e.eventData as { depth?: number };
    return data.depth === 100;
  }).length;
  
  // 3. CTAクリック分析（DBとGA4の両方から）
  // DBから
  const buttonClicks = lpEvents.filter(e => e.eventName === 'ui_button_click');
  const linkClicks = lpEvents.filter(e => e.eventName === 'ui_link_click');
  
  // GA4からも取得
  const ga4ButtonClicks = ga4Events['ui_button_click'] || [];
  const ga4LinkClicks = ga4Events['ui_link_click'] || [];
  
  // GA4のデータを集計（locationパラメータでLPページ（/）をフィルタリング）
  // 注意: GA4のデータにはlocationフィルタがないため、全イベントをカウント
  const ga4TotalButtonClicks = ga4ButtonClicks.reduce((sum, data) => sum + data.eventCount, 0);
  const ga4TotalLinkClicks = ga4LinkClicks.reduce((sum, data) => sum + data.eventCount, 0);
  
  // DBからの詳細分析（ボタンラベルやリンクURLで分類）
  const loginButtonClicks = buttonClicks.filter(e => {
    const data = e.eventData as { button_label?: string };
    return data.button_label?.includes('ログイン') || data.button_label?.includes('新規登録');
  }).length;
  
  const searchButtonClicks = buttonClicks.filter(e => {
    const data = e.eventData as { button_label?: string };
    return data.button_label?.includes('今すぐ見る') || data.button_label?.includes('見る');
  }).length;
  
  const discordButtonClicks = buttonClicks.filter(e => {
    const data = e.eventData as { button_label?: string };
    return data.button_label?.includes('Discord') || data.button_label?.includes('コミュニティ');
  }).length;
  
  const loginLinkClicks = linkClicks.filter(e => {
    const data = e.eventData as { link_url?: string };
    return data.link_url?.includes('/auth/login') || data.link_url?.includes('/auth/register');
  }).length;
  
  // GA4のデータも含めた合計（GA4の方が正確な可能性があるため）
  const totalClicks = Math.max(
    loginButtonClicks + searchButtonClicks + discordButtonClicks + loginLinkClicks,
    ga4TotalButtonClicks + ga4TotalLinkClicks
  );
  
  // GA4のデータ取得は後で追加（API経由または別スクリプトで実装）
  // console.log(`📊 DBからのCTAクリック: ${buttonClicks.length + linkClicks.length}件`);
  // console.log(`📊 GA4からのCTAクリック: ${ga4TotalButtonClicks + ga4TotalLinkClicks}件\n`);
  
  // 4. カルーセル分析
  const carouselEvents = lpEvents.filter(e => e.eventName === 'ui_carousel_swipe');
  const leftSwipes = carouselEvents.filter(e => {
    const data = e.eventData as { direction?: string };
    return data.direction === 'left';
  }).length;
  const rightSwipes = carouselEvents.filter(e => {
    const data = e.eventData as { direction?: string };
    return data.direction === 'right';
  }).length;
  
  // 5. 離脱分析（スクロールなしで離脱 = バウンス）
  // 各IPアドレスごとに、スクロールイベントがない訪問をバウンスとみなす
  const ipScrollMap = new Map<string, boolean>();
  scrollEvents.forEach(event => {
    if (event.ipAddress) {
      ipScrollMap.set(event.ipAddress, true);
    }
  });
  
  const bouncedIPs = Array.from(uniqueIPs).filter(ip => !ipScrollMap.has(ip));
  const bounceRate = visits > 0 ? (bouncedIPs.length / visits) * 100 : 0;
  
  // 6. デバイス別分析
  const deviceCounts = {
    mobile: 0,
    desktop: 0,
    tablet: 0,
    unknown: 0
  };
  
  lpEvents.forEach(event => {
    const device = detectDevice(event.userAgent);
    deviceCounts[device]++;
  });
  
  // 7. 日別分析
  const dailyMap = new Map<string, {
    visits: Set<string>;
    uniqueVisitors: Set<string>;
    scrollDepth25: number;
    scrollDepth50: number;
    scrollDepth75: number;
    scrollDepth100: number;
    ctaClicks: number;
  }>();
  
  lpEvents.forEach(event => {
    const date = event.createdAt.toISOString().split('T')[0]!;
    
    if (!dailyMap.has(date)) {
      dailyMap.set(date, {
        visits: new Set(),
        uniqueVisitors: new Set(),
        scrollDepth25: 0,
        scrollDepth50: 0,
        scrollDepth75: 0,
        scrollDepth100: 0,
        ctaClicks: 0
      });
    }
    
    const dayData = dailyMap.get(date)!;
    
    if (event.ipAddress) {
      dayData.visits.add(event.ipAddress);
    }
    if (event.userId) {
      dayData.uniqueVisitors.add(event.userId);
    }
    
    if (event.eventName === 'ui_scroll_depth') {
      const data = event.eventData as { depth?: number };
      if (data.depth === 25) dayData.scrollDepth25++;
      if (data.depth === 50) dayData.scrollDepth50++;
      if (data.depth === 75) dayData.scrollDepth75++;
      if (data.depth === 100) dayData.scrollDepth100++;
    }
    
    if (event.eventName === 'ui_button_click' || event.eventName === 'ui_link_click') {
      dayData.ctaClicks++;
    }
  });
  
  const dailyMetrics = Array.from(dailyMap.entries())
    .map(([date, data]) => ({
      date,
      visits: data.visits.size,
      uniqueVisitors: data.uniqueVisitors.size,
      scrollDepth25: data.scrollDepth25,
      scrollDepth50: data.scrollDepth50,
      scrollDepth75: data.scrollDepth75,
      scrollDepth100: data.scrollDepth100,
      ctaClicks: data.ctaClicks
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  
  return {
    totalVisits: visits,
    uniqueVisitors: uniqueVisitors,
    timeRange: {
      startDate: startDate.toISOString().split('T')[0]!,
      endDate: now.toISOString().split('T')[0]!
    },
    scrollDepth: {
      depth25: scrollDepth25,
      depth50: scrollDepth50,
      depth75: scrollDepth75,
      depth100: scrollDepth100,
      depth25Rate: visits > 0 ? (scrollDepth25 / visits) * 100 : 0,
      depth50Rate: visits > 0 ? (scrollDepth50 / visits) * 100 : 0,
      depth75Rate: visits > 0 ? (scrollDepth75 / visits) * 100 : 0,
      depth100Rate: visits > 0 ? (scrollDepth100 / visits) * 100 : 0
    },
    ctaClicks: {
      loginButton: loginButtonClicks + loginLinkClicks,
      searchButton: searchButtonClicks,
      discordButton: discordButtonClicks,
      totalClicks: totalClicks,
      clickRate: visits > 0 ? (totalClicks / visits) * 100 : 0,
      ga4ButtonClicks: ga4TotalButtonClicks,
      ga4LinkClicks: ga4TotalLinkClicks,
      ga4TotalClicks: ga4TotalButtonClicks + ga4TotalLinkClicks
    },
    carousel: {
      totalSwipes: carouselEvents.length,
      leftSwipes: leftSwipes,
      rightSwipes: rightSwipes,
      avgSwipesPerVisit: visits > 0 ? carouselEvents.length / visits : 0
    },
    bounce: {
      bounced: bouncedIPs.length,
      bounceRate: bounceRate
    },
    deviceBreakdown: {
      mobile: deviceCounts.mobile,
      desktop: deviceCounts.desktop,
      tablet: deviceCounts.tablet,
      mobileRate: lpEvents.length > 0 ? (deviceCounts.mobile / lpEvents.length) * 100 : 0
    },
    dailyMetrics
  };
}

async function printAnalysis(metrics: LPPerformanceMetrics) {
  console.log('='.repeat(70));
  console.log('📊 LPパフォーマンス分析結果');
  console.log('='.repeat(70));
  console.log();
  
  // 基本統計
  console.log('📈 基本統計');
  console.log('-'.repeat(70));
  console.log(`期間: ${metrics.timeRange.startDate} ～ ${metrics.timeRange.endDate}`);
  console.log(`総訪問数: ${metrics.totalVisits.toLocaleString()}回`);
  console.log(`ユニークビジター数: ${metrics.uniqueVisitors.toLocaleString()}人`);
  console.log();
  
  // スクロール深度
  console.log('📜 スクロール深度分析');
  console.log('-'.repeat(70));
  console.log(`25%まで: ${metrics.scrollDepth.depth25.toLocaleString()}回 (${metrics.scrollDepth.depth25Rate.toFixed(1)}%)`);
  console.log(`50%まで: ${metrics.scrollDepth.depth50.toLocaleString()}回 (${metrics.scrollDepth.depth50Rate.toFixed(1)}%)`);
  console.log(`75%まで: ${metrics.scrollDepth.depth75.toLocaleString()}回 (${metrics.scrollDepth.depth75Rate.toFixed(1)}%)`);
  console.log(`100%まで: ${metrics.scrollDepth.depth100.toLocaleString()}回 (${metrics.scrollDepth.depth100Rate.toFixed(1)}%)`);
  console.log();
  
  // CTAクリック
  console.log('🖱️  CTAクリック分析');
  console.log('-'.repeat(70));
  console.log(`「ログイン/新規登録」ボタン: ${metrics.ctaClicks.loginButton.toLocaleString()}回 (DB)`);
  console.log(`「今すぐ見る」ボタン: ${metrics.ctaClicks.searchButton.toLocaleString()}回 (DB)`);
  console.log(`「Discordコミュニティ」ボタン: ${metrics.ctaClicks.discordButton.toLocaleString()}回 (DB)`);
  console.log(`合計クリック数(DB): ${(metrics.ctaClicks.loginButton + metrics.ctaClicks.searchButton + metrics.ctaClicks.discordButton).toLocaleString()}回`);
  if (metrics.ctaClicks.ga4TotalClicks > 0) {
    console.log(`合計クリック数(GA4): ${metrics.ctaClicks.ga4TotalClicks.toLocaleString()}回`);
    console.log(`  └ ボタン: ${metrics.ctaClicks.ga4ButtonClicks.toLocaleString()}回`);
    console.log(`  └ リンク: ${metrics.ctaClicks.ga4LinkClicks.toLocaleString()}回`);
  }
  console.log(`クリック率: ${metrics.ctaClicks.clickRate.toFixed(2)}%`);
  console.log();
  
  // カルーセル
  console.log('🎠 カルーセル分析');
  console.log('-'.repeat(70));
  console.log(`総スワイプ数: ${metrics.carousel.totalSwipes.toLocaleString()}回`);
  console.log(`左スワイプ: ${metrics.carousel.leftSwipes.toLocaleString()}回`);
  console.log(`右スワイプ: ${metrics.carousel.rightSwipes.toLocaleString()}回`);
  console.log(`訪問あたり平均スワイプ数: ${metrics.carousel.avgSwipesPerVisit.toFixed(2)}回`);
  console.log();
  
  // 離脱分析
  console.log('🚪 離脱分析');
  console.log('-'.repeat(70));
  console.log(`バウンス数（スクロールなしで離脱）: ${metrics.bounce.bounced.toLocaleString()}回`);
  console.log(`バウンス率: ${metrics.bounce.bounceRate.toFixed(2)}%`);
  console.log();
  
  // デバイス別
  console.log('📱 デバイス別分析');
  console.log('-'.repeat(70));
  console.log(`モバイル: ${metrics.deviceBreakdown.mobile.toLocaleString()}回 (${metrics.deviceBreakdown.mobileRate.toFixed(1)}%)`);
  console.log(`デスクトップ: ${metrics.deviceBreakdown.desktop.toLocaleString()}回`);
  console.log(`タブレット: ${metrics.deviceBreakdown.tablet.toLocaleString()}回`);
  console.log();
  
  // 日別分析（直近7日間）
  console.log('📅 日別分析（直近7日間）');
  console.log('-'.repeat(70));
  const recentDaily = metrics.dailyMetrics.slice(-7);
  recentDaily.forEach(day => {
    console.log(`${day.date}:`);
    console.log(`  訪問数: ${day.visits.toLocaleString()}回, ユニーク: ${day.uniqueVisitors.toLocaleString()}人`);
    console.log(`  スクロール深度: 25%(${day.scrollDepth25}), 50%(${day.scrollDepth50}), 75%(${day.scrollDepth75}), 100%(${day.scrollDepth100})`);
    console.log(`  CTAクリック: ${day.ctaClicks.toLocaleString()}回`);
    console.log();
  });
  
  // 推奨事項
  console.log('='.repeat(70));
  console.log('💡 推奨事項');
  console.log('='.repeat(70));
  console.log();
  
  if (metrics.scrollDepth.depth100Rate < 20) {
    console.log('⚠️  100%スクロール率が20%未満です。');
    console.log('   → LPが長すぎる可能性があります。情報を削減することを検討してください。');
    console.log();
  }
  
  if (metrics.bounce.bounceRate > 50) {
    console.log('⚠️  バウンス率が50%を超えています。');
    console.log('   → ファーストビューの改善が必要です。');
    console.log();
  }
  
  if (metrics.ctaClicks.clickRate < 5) {
    console.log('⚠️  CTAクリック率が5%未満です。');
    console.log('   → CTAボタンの配置やデザインを改善することを検討してください。');
    console.log();
  }
  
  if (metrics.deviceBreakdown.mobileRate > 70) {
    console.log('ℹ️  モバイルアクセスが70%以上です。');
    console.log('   → モバイル最適化を優先すべきです。');
    console.log();
  }
  
  if (metrics.scrollDepth.depth50Rate < 30) {
    console.log('⚠️  50%スクロール率が30%未満です。');
    console.log('   → ファーストビューで重要な情報を伝える必要があります。');
    console.log();
  }
}

async function main() {
  try {
    const days = process.argv[2] ? parseInt(process.argv[2], 10) : 30;
    
    if (isNaN(days) || days <= 0) {
      console.error('❌ エラー: 日数は正の整数である必要があります');
      console.error('使用方法: npm run analyze:lp [日数]');
      console.error('例: npm run analyze:lp 30');
      process.exit(1);
    }
    
    const metrics = await analyzeLPPerformance(days);
    await printAnalysis(metrics);
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

