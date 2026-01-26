/**
 * YouTuber案件の費用対効果分析（実際のデータを使用）
 */

import dotenv from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const prisma = createPrismaClient();

// 実際のデータ
const YOUTUBER_CAMPAIGN = {
  cost: 55000, // 55,000円
  videoViews: 31000, // 3.1万再生
  createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 2週間前
};

async function analyzeYouTuberROI() {
  const now = new Date();
  const campaignStart = YOUTUBER_CAMPAIGN.createdAt;
  
  console.log('📊 YouTuber案件の詳細分析\n');
  console.log('='.repeat(70));
  
  // 1. キャンペーン開始以降の登録ユーザー数
  const totalUsers = await prisma.user.count({
    where: {
      deletedAt: null,
      createdAt: { gte: campaignStart }
    }
  });
  
  // 2. アクティブユーザー数
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const activeUsers7Days = await prisma.userAccount.count({
    where: {
      lastLoginAt: { gte: sevenDaysAgo }
    }
  });
  
  // 3. パーティ作成者数
  const partyCreators = await prisma.user.count({
    where: {
      deletedAt: null,
      createdAt: { gte: campaignStart },
      createdParties: { some: {} }
    }
  });
  
  // 4. パーティ参加者数
  const partyParticipants = await prisma.user.count({
    where: {
      deletedAt: null,
      createdAt: { gte: campaignStart },
      partyMembers: { some: {} }
    }
  });
  
  // 5. リテンション率計算
  const recentUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdAt: { gte: campaignStart }
    },
    include: {
      account: true
    }
  });
  
  let retention1Day = 0;
  let retention7Day = 0;
  let eligible1Day = 0;
  let eligible7Day = 0;
  
  for (const user of recentUsers) {
    const daysSinceReg = Math.floor((now.getTime() - user.createdAt.getTime()) / (24 * 60 * 60 * 1000));
    const daysSinceLogin = user.account?.lastLoginAt 
      ? Math.floor((now.getTime() - new Date(user.account.lastLoginAt).getTime()) / (24 * 60 * 60 * 1000))
      : null;
    
    if (daysSinceReg >= 1) {
      eligible1Day++;
      if (daysSinceLogin !== null && daysSinceLogin <= 1) {
        retention1Day++;
      }
    }
    
    if (daysSinceReg >= 7) {
      eligible7Day++;
      if (daysSinceLogin !== null && daysSinceLogin <= 7) {
        retention7Day++;
      }
    }
  }
  
  const retention1DayRate = eligible1Day > 0 ? (retention1Day / eligible1Day) * 100 : 0;
  const retention7DayRate = eligible7Day > 0 ? (retention7Day / eligible7Day) * 100 : 0;
  
  // 6. コンバージョン計算
  const viewToVisitRate = (8457 / YOUTUBER_CAMPAIGN.videoViews) * 100; // 動画視聴 → サイト訪問
  const visitToSessionRate = (997 / 8457) * 100; // 訪問 → セッション
  const sessionToSignupRate = (totalUsers / 997) * 100; // セッション → 登録
  const viewToSignupRate = (totalUsers / YOUTUBER_CAMPAIGN.videoViews) * 100; // 動画視聴 → 登録
  
  // 7. コスト計算
  const costPerUser = totalUsers > 0 ? YOUTUBER_CAMPAIGN.cost / totalUsers : 0;
  const costPerActiveUser = activeUsers7Days > 0 ? YOUTUBER_CAMPAIGN.cost / activeUsers7Days : 0;
  const costPerView = YOUTUBER_CAMPAIGN.cost / YOUTUBER_CAMPAIGN.videoViews;
  
  // 8. ROI計算（ユーザー1人の価値を100円と仮定）
  const USER_LIFETIME_VALUE = 100;
  const totalValue = totalUsers * USER_LIFETIME_VALUE;
  const roi = ((totalValue - YOUTUBER_CAMPAIGN.cost) / YOUTUBER_CAMPAIGN.cost) * 100;
  
  // 9. 結果表示
  console.log('\n📺 キャンペーン基本情報');
  console.log('-'.repeat(70));
  console.log(`キャンペーン開始日: ${campaignStart.toLocaleDateString('ja-JP')}`);
  console.log(`経過日数: ${Math.floor((now.getTime() - campaignStart.getTime()) / (24 * 60 * 60 * 1000))}日`);
  console.log(`動画再生数: ${YOUTUBER_CAMPAIGN.videoViews.toLocaleString()}回`);
  console.log(`総コスト: ¥${YOUTUBER_CAMPAIGN.cost.toLocaleString()}`);
  
  console.log('\n👥 ユーザー獲得指標');
  console.log('-'.repeat(70));
  console.log(`累積ページビュー: 8,457`);
  console.log(`累積セッション数: 997`);
  console.log(`登録ユーザー数: ${totalUsers}人`);
  console.log(`アクティブユーザー（過去7日）: ${activeUsers7Days}人`);
  console.log(`パーティ作成者: ${partyCreators}人 (${(partyCreators / totalUsers * 100).toFixed(1)}%)`);
  console.log(`パーティ参加者: ${partyParticipants}人 (${(partyParticipants / totalUsers * 100).toFixed(1)}%)`);
  
  console.log('\n📈 コンバージョン率');
  console.log('-'.repeat(70));
  console.log(`動画視聴 → サイト訪問: ${viewToVisitRate.toFixed(2)}%`);
  console.log(`サイト訪問 → セッション: ${visitToSessionRate.toFixed(2)}%`);
  console.log(`セッション → 登録: ${sessionToSignupRate.toFixed(2)}%`);
  console.log(`動画視聴 → 登録: ${viewToSignupRate.toFixed(2)}%`);
  console.log(`\n※ 1回の動画視聴で${(100 / viewToSignupRate).toFixed(0)}人に1人が登録`);
  
  console.log('\n📅 リテンション率');
  console.log('-'.repeat(70));
  console.log(`1日後リテンション: ${retention1DayRate.toFixed(1)}% (${retention1Day}/${eligible1Day}人)`);
  console.log(`7日後リテンション: ${retention7DayRate.toFixed(1)}% (${retention7Day}/${eligible7Day}人)`);
  
  console.log('\n💰 費用対効果');
  console.log('-'.repeat(70));
  console.log(`1ユーザーあたりのコスト: ¥${costPerUser.toFixed(0)}`);
  console.log(`1アクティブユーザーあたりのコスト: ¥${costPerActiveUser.toFixed(0)}`);
  console.log(`1再生あたりのコスト: ¥${costPerView.toFixed(2)}`);
  console.log(`\nROI: ${roi > 0 ? '+' : ''}${roi.toFixed(1)}%`);
  console.log(`（ユーザー1人の価値を¥${USER_LIFETIME_VALUE}と仮定）`);
  
  // 10. 推奨事項
  console.log('\n💡 分析結果と推奨事項');
  console.log('='.repeat(70));
  
  if (viewToSignupRate < 1) {
    console.log('⚠️  コンバージョン率が低い（動画視聴 → 登録が1%未満）');
    console.log('   → 動画内でのCTA強化が必要かもしれません');
    console.log('   → 説明欄のリンクや呼びかけを見直す');
  }
  
  if (sessionToSignupRate < 10) {
    console.log('⚠️  セッション → 登録のコンバージョン率が低い（10%未満）');
    console.log('   → オンボーディングの改善が必要かもしれません');
    console.log('   → 登録プロセスの簡素化を検討');
  }
  
  if (retention1DayRate < 30) {
    console.log('⚠️  1日後リテンション率が低い（30%未満）');
    console.log('   → 初回体験の改善が必要です');
    console.log('   → 登録直後のオンボーディングを強化');
  }
  
  if (costPerUser > 1000) {
    console.log('⚠️  1ユーザーあたりのコストが高い（¥1,000超）');
    console.log('   → 他の施策（Discord、リファラルなど）と比較が必要');
  } else {
    console.log('✅ 1ユーザーあたりのコストは比較的低い');
  }
  
  // 11. 他の施策との比較
  console.log('\n📊 他の施策との比較');
  console.log('-'.repeat(70));
  console.log('【YouTuber案件】');
  console.log(`  コスト: ¥${YOUTUBER_CAMPAIGN.cost.toLocaleString()}`);
  console.log(`  獲得数: ${totalUsers}人`);
  console.log(`  単価: ¥${costPerUser.toFixed(0)}`);
  console.log(`  リテンション7日: ${retention7DayRate.toFixed(1)}%`);
  
  console.log('\n【リファラルプログラム（推奨）】');
  console.log('  コスト: 無料');
  console.log('  獲得数: 可変（既存ユーザーの紹介）');
  console.log('  単価: 無料');
  console.log('  リテンション7日: 100%（前回分析より）');
  console.log('  → 最もコストパフォーマンスが高い');
  
  console.log('\n【Discordコミュニティ（推奨）】');
  console.log('  コスト: 無料（時間のみ）');
  console.log('  獲得数: 月50-100人（見込み）');
  console.log('  単価: 無料');
  console.log('  → ターゲットの精度が高い');
  
  console.log('\n' + '='.repeat(70));
  console.log('📝 結論');
  console.log('='.repeat(70));
  console.log(`YouTuber案件は ${totalUsers}人のユーザーを獲得しました。`);
  console.log(`1ユーザーあたり¥${costPerUser.toFixed(0)}のコストがかかっています。`);
  
  if (roi < 0) {
    console.log(`\n⚠️  現在のROIはマイナスです（ユーザー価値を¥${USER_LIFETIME_VALUE}と仮定）。`);
    console.log('   ただし、リテンション率やアクティブ率が向上すれば、長期的にはプラスになる可能性があります。');
  }
  
  console.log('\n💡 次のYouTuber案件を検討する場合:');
  console.log('  1. コンバージョン率の改善施策を実施してから');
  console.log('  2. リテンション率が向上してから');
  console.log('  3. 無料施策（リファラル、Discord）の効果を確認してから');
  
  console.log('\n推奨: まずは無料施策を試してから、YouTuber案件を継続的に検討することをおすすめします。');
}

async function main() {
  try {
    await analyzeYouTuberROI();
  } catch (error) {
    console.error('エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();













