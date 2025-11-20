'use client';

export const dynamic = 'force-dynamic';

import { TrendingUp, BarChart3, MousePointerClick } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface UIEventSummary {
  totalEvents: number;
  totalUniqueUsers: number;
  averageEventsPerDay: number;
  averageUsersPerDay: number;
}

interface RawUIEvent {
  id: string;
  eventName: string;
  eventData: Record<string, unknown>;
  location: string | null;
  userId: string | null;
  createdAt: string;
  count: number;
}

interface UIAnalytics {
  eventData: Record<string, Array<{
    eventName: string;
    eventCount: number;
    uniqueUsers: number;
    date: string;
  }>>;
  eventSummaries: Record<string, UIEventSummary>;
  rawEvents?: RawUIEvent[];
  totalCount?: number;
  limit?: number;
  offset?: number;
}

interface AnalyticsData {
  totalPageViews: number; // 累積ページビュー数
  uniqueVisitors: number; // 過去30分のアクティブユーザー数（GA4）
  todayPageViews: number; // 本日のページビュー数
  todaySessions: number; // 本日のセッション数
  medianSessionDuration: number; // 中央値セッション時間（秒）
  uiEvents: UIAnalytics;
}

export default function AccessAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  const fetchAnalytics = async (withRealtime = false) => {
    try {
      setLoading(true);
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch(
        withRealtime ? '/api/admin/analytics?refreshRealtime=true' : '/api/admin/analytics',
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        
        // デバッグ用: 開発環境でのみログ出力
        if (process.env.NODE_ENV === 'development') {
          // eslint-disable-next-line no-console
          console.log('Analytics API Response:', {
            hasAnalytics: !!data.analytics,
            hasUIEvents: !!data.analytics?.uiEvents,
            uiEventsKeys: data.analytics?.uiEvents ? Object.keys(data.analytics.uiEvents) : [],
            eventSummariesCount: data.analytics?.uiEvents?.eventSummaries ? Object.keys(data.analytics.uiEvents.eventSummaries).length : 0,
            eventSummaries: data.analytics?.uiEvents?.eventSummaries ? Object.keys(data.analytics.uiEvents.eventSummaries) : [],
            eventDataCount: data.analytics?.uiEvents?.eventData ? Object.keys(data.analytics.uiEvents.eventData).length : 0
          });
        }
        
        setAnalytics({
          totalPageViews: data.analytics.access.totalPageViews,
          uniqueVisitors: data.analytics.access.uniqueVisitors,
          todayPageViews: data.analytics.access.todayPageViews,
          todaySessions: data.analytics.access.todaySessions,
          medianSessionDuration: data.analytics.access.medianSessionDuration,
          uiEvents: data.analytics.uiEvents || { eventData: {}, eventSummaries: {} }
        });
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (process.env.NODE_ENV === 'development') {
          // eslint-disable-next-line no-console
          console.error('Analytics API Error:', response.status, errorData);
        }
        toast.error('エラー', `アクセス統計の取得に失敗しました (${response.status})`);
      }
    } catch (_error) {
      toast.error('エラー', 'アクセス統計の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    
    fetchAnalytics();
  }, [isInitialized, userData, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isInitialized || (isAuthenticated && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold mb-2 text-foreground">読み込み中...</h2>
        </div>
      </div>
    );
  }

  if (userData?.account?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2 text-foreground">アクセス拒否</h2>
          <p className="text-muted-foreground">管理者権限が必要です</p>
        </div>
      </div>
    );
  }

  const eventDisplayName: Record<string, string> = {
    'ui_button_click': 'ボタンクリック',
    'ui_filter_change': 'フィルタ変更',
    'ui_mode_change': 'モード切替',
    'ui_page_transition': 'ページ遷移',
    'ui_tab_switch': 'タブ切替',
    'ui_dialog_open': 'ダイアログ表示',
    'ui_dialog_close': 'ダイアログ閉じる',
    'ui_error': 'UIエラー',
    'ui_select_change': 'セレクト変更',
    'ui_switch_change': 'スイッチ変更',
    'ui_link_click': 'リンククリック',
    'ui_slider_change': 'スライダー操作',
    'ui_notification_click': '通知クリック',
    'ui_notification_read': '通知既読',
    'ui_carousel_swipe': 'カルーセルスワイプ',
    'ui_scroll_depth': 'スクロール深度'
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/admin" showBorder={true} />
      </header>
      
      <div className="pt-16 container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">アクセス統計</h1>
              <p className="text-muted-foreground">GA4データとUI操作分析</p>
            </div>
            <Button onClick={() => fetchAnalytics(true)} disabled={loading} variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              更新
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">アクセス統計を読み込んでいます...</p>
          </div>
        ) : analytics ? (
          <div className="space-y-8">
            {/* GA4データ */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                GA4データ
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      累積ページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-600">{analytics.totalPageViews.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      全期間（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      アクティブユーザー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">{analytics.uniqueVisitors.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      過去30分（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      本日のページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-orange-600">{analytics.todayPageViews.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      今日（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      本日のセッション数
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-purple-600">{analytics.todaySessions.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      今日（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      中央値セッション時間
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-cyan-600">
                      {analytics.medianSessionDuration > 0 
                        ? `${Math.floor(analytics.medianSessionDuration / 60)}分${Math.floor(analytics.medianSessionDuration % 60)}秒`
                        : '0秒'}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      過去30日間中央値（GA4）
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* UI操作分析 */}
            {analytics.uiEvents && analytics.uiEvents.rawEvents && analytics.uiEvents.rawEvents.length > 0 ? (
              <div>
                  <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                    <MousePointerClick className="h-5 w-5" />
                    UI操作分析（過去7日間・上位10件）
                  </h2>
                  <div className="text-sm text-muted-foreground">
                    全{analytics.uiEvents.totalCount?.toLocaleString() || 0}件中、上位10件を表示
                  </div>
                </div>
                
                {/* 生データリスト */}
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-muted/50 border-b border-border">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">件数</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">イベント名</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">最新データ</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">最新日時</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">ページ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {analytics.uiEvents.rawEvents.map((event) => (
                            <tr key={event.id} className="hover:bg-muted/30 transition-colors">
                              <td className="px-4 py-3 text-sm text-foreground">
                                <span className="font-bold text-lg">{event.count.toLocaleString()}</span>
                                <span className="text-xs text-muted-foreground block">件</span>
                              </td>
                              <td className="px-4 py-3 text-sm text-foreground">
                                <span className="font-medium">{eventDisplayName[event.eventName] || event.eventName}</span>
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground">
                                <pre className="text-xs bg-muted/50 p-2 rounded overflow-x-auto max-w-md">
                                  {JSON.stringify(event.eventData, null, 2)}
                                </pre>
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                                {new Date(event.createdAt).toLocaleString('ja-JP')}
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground">
                                {event.location || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                  <MousePointerClick className="h-5 w-5" />
                  UI操作分析
                </h2>
                <Card>
                  <CardContent className="p-8 text-center">
                    <BarChart3 className="h-16 w-16 mx-auto mb-4 opacity-50 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2 text-foreground">データ収集中</h3>
                    <p className="text-muted-foreground mb-4">
                      UI操作イベントのデータがまだありません。<br />
                      ユーザーがUI操作を行うと、ここにデータが表示されます。
                    </p>
                    <div className="mt-4 text-xs text-muted-foreground space-y-1">
                      <p>※ GA4のサービスアカウント権限を確認してください</p>
                      <p>※ ブラウザのコンソール（F12）でエラーを確認できます</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">データがありません</p>
          </div>
        )}
      </div>
    </div>
  );
}
