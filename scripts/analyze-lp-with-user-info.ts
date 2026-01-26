/**
 * LP分析スクリプト（ユーザー情報付き）
 * 開発者のクリックを除外できるように
 */

import dotenv from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const prisma = createPrismaClient();

async function getDeveloperUserIds(): Promise<string[]> {
  // specialFlagsに'developer'が含まれているユーザーIDを取得
  const developers = await prisma.user.findMany({
    where: {
      account: {
        specialFlags: {
          has: 'developer'
        }
      }
    },
    select: {
      id: true,
      displayID: true,
      name: true
    }
  });

  return developers.map(d => d.id);
}

async function analyzeLPWithUserInfo(days: number = 30) {
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const startDateStr = startDate.toISOString().split('T')[0]!;
  const endDateStr = now.toISOString().split('T')[0]!;

  console.log('🔍 LP分析（ユーザー情報付き）を開始します...\n');
  console.log(`分析期間: ${startDateStr} ～ ${endDateStr} (${days}日間)\n`);

  // 開発者ユーザーIDを取得
  const developerUserIds = await getDeveloperUserIds();
  console.log(`👨‍💻 開発者ユーザー数: ${developerUserIds.length}人`);
  if (developerUserIds.length > 0) {
    const devUsers = await prisma.user.findMany({
      where: {
        id: { in: developerUserIds }
      },
      select: {
        displayID: true,
        name: true
      }
    });
    devUsers.forEach(user => {
      console.log(`   - ${user.displayID} (${user.name})`);
    });
    console.log();
  }

  // LPページのイベントを取得
  const allEvents = await prisma.uIEvent.findMany({
    where: {
      location: '/',
      createdAt: { gte: startDate }
    },
    orderBy: {
      createdAt: 'asc'
    }
  });

  console.log(`📊 取得したイベント数: ${allEvents.length}件\n`);

  // 開発者のイベントを除外
  const userEvents = allEvents.filter(e => !e.userId || !developerUserIds.includes(e.userId));
  const developerEvents = allEvents.filter(e => e.userId && developerUserIds.includes(e.userId));

  console.log(`📊 ユーザーイベント: ${userEvents.length}件`);
  console.log(`📊 開発者イベント: ${developerEvents.length}件（除外対象）\n`);

  // CTAクリック分析
  const userButtonClicks = userEvents.filter(e => e.eventName === 'ui_button_click');
  const devButtonClicks = developerEvents.filter(e => e.eventName === 'ui_button_click');

  console.log('='.repeat(70));
  console.log('📊 LP CTAクリック分析結果');
  console.log('='.repeat(70));
  console.log();

  // ユーザーのクリック分析
  console.log('👥 ユーザー（開発者除外）');
  console.log('-'.repeat(70));
  
  const userClickByLabel: Record<string, number> = {};
  userButtonClicks.forEach(event => {
    const data = event.eventData as { button_label?: string };
    const label = data.button_label || '不明';
    userClickByLabel[label] = (userClickByLabel[label] || 0) + 1;
  });

  const totalUserClicks = userButtonClicks.length;
  console.log(`総クリック数: ${totalUserClicks.toLocaleString()}回`);
  
  Object.entries(userClickByLabel)
    .sort((a, b) => b[1] - a[1])
    .forEach(([label, count]) => {
      const percentage = totalUserClicks > 0 ? (count / totalUserClicks * 100).toFixed(1) : '0.0';
      console.log(`  "${label}": ${count.toLocaleString()}回 (${percentage}%)`);
    });

  console.log();

  // 開発者のクリック（参考）
  if (devButtonClicks.length > 0) {
    console.log('👨‍💻 開発者（参考）');
    console.log('-'.repeat(70));
    
    const devClickByLabel: Record<string, number> = {};
    devButtonClicks.forEach(event => {
      const data = event.eventData as { button_label?: string };
      const label = data.button_label || '不明';
      devClickByLabel[label] = (devClickByLabel[label] || 0) + 1;
    });

    console.log(`総クリック数: ${devButtonClicks.length.toLocaleString()}回（除外済み）`);
    
    Object.entries(devClickByLabel)
      .sort((a, b) => b[1] - a[1])
      .forEach(([label, count]) => {
        console.log(`  "${label}": ${count.toLocaleString()}回`);
      });
    console.log();
  }

  // ユーザー情報の詳細分析
  console.log('='.repeat(70));
  console.log('👥 ユーザー詳細分析');
  console.log('='.repeat(70));
  console.log();

  // ユニークユーザー数
  const uniqueUserIds = new Set<string>();
  const uniqueIPs = new Set<string>();
  
  userButtonClicks.forEach(event => {
    if (event.userId) {
      uniqueUserIds.add(event.userId);
    }
    if (event.ipAddress) {
      uniqueIPs.add(event.ipAddress);
    }
  });

  console.log(`ユニークユーザーID数: ${uniqueUserIds.size}人`);
  console.log(`ユニークIPアドレス数: ${uniqueIPs.size}個`);
  console.log();

  // IPアドレス別のクリック数（上位5件）
  const ipClickCount: Record<string, number> = {};
  userButtonClicks.forEach(event => {
    if (event.ipAddress) {
      ipClickCount[event.ipAddress] = (ipClickCount[event.ipAddress] || 0) + 1;
    }
  });

  const topIPs = Object.entries(ipClickCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (topIPs.length > 0) {
    console.log('IPアドレス別クリック数（上位5件）:');
    topIPs.forEach(([ip, count]) => {
      console.log(`  ${ip}: ${count}回`);
    });
    console.log();
  }

  // ユーザーID別のクリック数（ログインユーザー、上位5件）
  const userIdClickCount: Record<string, number> = {};
  userButtonClicks.forEach(event => {
    if (event.userId) {
      userIdClickCount[event.userId] = (userIdClickCount[event.userId] || 0) + 1;
    }
  });

  const topUserIds = Object.entries(userIdClickCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (topUserIds.length > 0) {
    console.log('ユーザーID別クリック数（上位5件）:');
    for (const [userId, count] of topUserIds) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { displayID: true, name: true }
      });
      const displayName = user ? `${user.displayID} (${user.name})` : userId.substring(0, 8);
      console.log(`  ${displayName}: ${count}回`);
    }
    console.log();
  }

  // 日別分析
  console.log('='.repeat(70));
  console.log('📅 日別分析（ユーザー、開発者除外）');
  console.log('='.repeat(70));
  console.log();

  const dailyClicks: Record<string, number> = {};
  userButtonClicks.forEach(event => {
    const date = event.createdAt.toISOString().split('T')[0]!;
    dailyClicks[date] = (dailyClicks[date] || 0) + 1;
  });

  const recentDays = Object.entries(dailyClicks)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 7);

  if (recentDays.length > 0) {
    recentDays.forEach(([date, count]) => {
      console.log(`${date}: ${count.toLocaleString()}回`);
    });
  } else {
    console.log('データがありません');
  }

  console.log();
}

async function main() {
  try {
    const days = process.argv[2] ? parseInt(process.argv[2], 10) : 30;
    
    if (isNaN(days) || days <= 0) {
      console.error('❌ エラー: 日数は正の整数である必要があります');
      console.error('使用方法: npm run analyze:lp:users [日数]');
      console.error('例: npm run analyze:lp:users 30');
      process.exit(1);
    }
    
    await analyzeLPWithUserInfo(days);
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();












