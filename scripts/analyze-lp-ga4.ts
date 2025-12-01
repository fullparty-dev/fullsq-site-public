/**
 * GA4からLPのCTAクリックデータを取得して分析するスクリプト
 */

import dotenv from 'dotenv';
import { Buffer } from 'node:buffer';
import { google } from 'googleapis';

// .envファイルから環境変数を読み込む
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

type ServiceAccountCredentials = {
  clientEmail: string;
  privateKey: string;
};

const SCOPES = ['https://www.googleapis.com/auth/analytics.readonly'];

function getServiceAccountCredentials(): ServiceAccountCredentials | null {
  const explicitEmail = process.env.GA4_SERVICE_ACCOUNT_EMAIL;
  const explicitKey = process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (explicitEmail && explicitKey) {
    return {
      clientEmail: explicitEmail,
      privateKey: explicitKey
    };
  }

  const jsonString = process.env.GA4_SERVICE_ACCOUNT_JSON;
  if (!jsonString) {
    return null;
  }

  try {
    const parsed = JSON.parse(jsonString);
    return {
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key
    };
  } catch (_error) {
    try {
      const decoded = JSON.parse(Buffer.from(jsonString, 'base64').toString('utf-8'));
      return {
        clientEmail: decoded.client_email,
        privateKey: decoded.private_key
      };
    } catch (_decodeError) {
      return null;
    }
  }
}

interface GA4ButtonClickData {
  buttonLabel: string;
  clickCount: number;
  uniqueUsers: number;
  date?: string;
}

async function fetchLPButtonClicks(
  startDate: string,
  endDate: string
): Promise<GA4ButtonClickData[]> {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    console.error('❌ GA4 credentials or property id not configured');
    console.log('必要な環境変数:');
    console.log('  - GA4_PROPERTY_ID');
    console.log('  - GA4_SERVICE_ACCOUNT_EMAIL または GA4_SERVICE_ACCOUNT_JSON');
    return [];
  }

  try {
    const auth = new google.auth.JWT({
      email: credentials.clientEmail,
      key: credentials.privateKey.replace(/\\n/g, '\n'),
      scopes: SCOPES
    });

    const analyticsData = google.analyticsdata({
      version: 'v1beta',
      auth
    });

    console.log('📊 GA4からデータを取得中...\n');

    // ui_button_clickイベントを取得（ページパスでフィルタ）
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate,
            endDate
          }
        ],
        dimensions: [
          { name: 'eventName' },
          { name: 'date' },
          { name: 'pagePath' },
          { name: 'deviceCategory' }, // デバイスカテゴリー
          { name: 'hour' }, // 時間帯
          { name: 'city' } // 都市（大まかな位置情報）
        ],
        metrics: [
          { name: 'eventCount' },
          { name: 'activeUsers' }
        ],
        dimensionFilter: {
          andGroup: {
            expressions: [
              {
                filter: {
                  fieldName: 'eventName',
                  stringFilter: {
                    matchType: 'EXACT',
                    value: 'ui_button_click'
                  }
                }
              },
              {
                filter: {
                  fieldName: 'pagePath',
                  stringFilter: {
                    matchType: 'EXACT',
                    value: '/'
                  }
                }
              }
            ]
          }
        },
        orderBys: [
          {
            dimension: {
              dimensionName: 'date'
            }
          }
        ]
      }
    });

    const rows = response.data.rows || [];
    
    // 総クリック数を取得
    const totalClicks = rows.reduce((sum, row) => {
      return sum + Number(row.metricValues?.[0]?.value || 0);
    }, 0);
    
    const totalUsers = rows.reduce((sum, row) => {
      return sum + Number(row.metricValues?.[1]?.value || 0);
    }, 0);

    console.log(`✅ GA4からデータを取得しました！\n`);
    
    // 詳細分析
    const dailyData: Record<string, number> = {};
    const deviceData: Record<string, number> = {};
    const hourData: Record<string, number> = {};
    const cityData: Record<string, number> = {};

    rows.forEach(row => {
      const date = row.dimensionValues?.[1]?.value || '';
      const device = row.dimensionValues?.[3]?.value || '不明';
      const hour = row.dimensionValues?.[4]?.value || '不明';
      const city = row.dimensionValues?.[5]?.value || '不明';
      const count = Number(row.metricValues?.[0]?.value || 0);

      if (date) dailyData[date] = (dailyData[date] || 0) + count;
      if (device) deviceData[device] = (deviceData[device] || 0) + count;
      if (hour) hourData[hour] = (hourData[hour] || 0) + count;
      if (city) cityData[city] = (cityData[city] || 0) + count;
    });

    // 詳細データを表示
    console.log('📊 詳細分析');
    console.log('-'.repeat(70));
    
    // デバイス別
    console.log('\nデバイス別クリック数:');
    Object.entries(deviceData)
      .sort((a, b) => b[1] - a[1])
      .forEach(([device, count]) => {
        const percentage = totalClicks > 0 ? (count / totalClicks * 100).toFixed(1) : '0.0';
        console.log(`  ${device}: ${count}回 (${percentage}%)`);
      });

    // 時間帯別（上位10時間帯）
    console.log('\n時間帯別クリック数（上位10）:');
    Object.entries(hourData)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([hour, count]) => {
        console.log(`  ${hour}時: ${count}回`);
      });

    // 都市別（上位5都市）
    console.log('\n都市別クリック数（上位5）:');
    Object.entries(cityData)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .forEach(([city, count]) => {
        console.log(`  ${city}: ${count}回`);
      });

    return [{
      buttonLabel: '合計（LPページ）',
      clickCount: totalClicks,
      uniqueUsers: totalUsers
    }];
  } catch (error) {
    console.error('❌ GA4データ取得エラー:', error);
    if (error instanceof Error) {
      if (error.message.includes('PERMISSION_DENIED') || error.message.includes('403')) {
        console.error('\n⚠️  権限エラーが発生しました。');
        console.error('Service AccountにGA4プロパティの「閲覧者」権限が付与されているか確認してください。');
      }
      if (error.message.includes('customEvent')) {
        console.error('\n⚠️  カスタムパラメータの取得に失敗しました。');
        console.error('GA4でカスタムパラメータが正しく設定されているか確認してください。');
      }
    }
    return [];
  }
}

async function analyzeLPFromGA4(days: number = 30) {
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const startDateStr = startDate.toISOString().split('T')[0]!;
  const endDateStr = now.toISOString().split('T')[0]!;

  console.log('🔍 GA4からLPのCTAクリックデータを取得して分析します...\n');
  console.log(`分析期間: ${startDateStr} ～ ${endDateStr} (${days}日間)\n`);

  const buttonClicks = await fetchLPButtonClicks(startDateStr, endDateStr);

  if (buttonClicks.length === 0) {
    console.log('⚠️  データが取得できませんでした。\n');
    console.log('考えられる原因:');
    console.log('1. GA4の認証情報が正しく設定されていない');
    console.log('2. 期間内にデータがない');
    console.log('3. カスタムパラメータが正しく設定されていない');
    console.log('4. 権限が不足している');
    return;
  }

  console.log('='.repeat(70));
  console.log('📊 LP CTAクリック分析結果（GA4から取得）');
  console.log('='.repeat(70));
  console.log();

  const totalClicks = buttonClicks.reduce((sum, item) => sum + item.clickCount, 0);
  const totalUsers = new Set(
    buttonClicks.flatMap(item => Array(item.uniqueUsers).fill(0).map((_, i) => `user_${i}`))
  ).size;

  console.log('📈 基本統計');
  console.log('-'.repeat(70));
  console.log(`期間: ${startDateStr} ～ ${endDateStr}`);
  console.log(`総クリック数: ${totalClicks.toLocaleString()}回`);
  console.log(`総ユーザー数: ${totalUsers.toLocaleString()}人`);
  console.log();

  console.log('🖱️  CTAクリック分析');
  console.log('-'.repeat(70));
  console.log(`総クリック数: ${totalClicks.toLocaleString()}回`);
  console.log(`総ユーザー数: ${totalUsers.toLocaleString()}人`);
  console.log();
  
  if (totalClicks > 0) {
    console.log('📝 注意: ボタン別の詳細な分析には、GA4管理画面での確認が必要です。');
    console.log('   GA4管理画面 → 「探索」→ カスタムパラメータ「button_label」で詳細を確認してください。');
    console.log();
  }

  console.log('='.repeat(70));
  console.log('💡 推奨事項');
  console.log('='.repeat(70));
  console.log();

  if (totalClicks === 0) {
    console.log('⚠️  CTAクリックが0回です。');
    console.log('   → ボタンの配置やデザインを改善することを検討してください。');
  } else {
    const topButton = buttonClicks[0];
    if (topButton) {
      console.log(`✅ 最もクリックされているボタン: "${topButton.buttonLabel}" (${topButton.clickCount}回)`);
    }
  }
}

async function main() {
  try {
    const days = process.argv[2] ? parseInt(process.argv[2], 10) : 30;
    
    if (isNaN(days) || days <= 0) {
      console.error('❌ エラー: 日数は正の整数である必要があります');
      console.error('使用方法: npm run analyze:lp:ga4 [日数]');
      console.error('例: npm run analyze:lp:ga4 30');
      process.exit(1);
    }
    
    await analyzeLPFromGA4(days);
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    process.exit(1);
  }
}

main();

