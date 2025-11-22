'use client';

import { BarChart3, Users, Gamepad2, TrendingUp, Star, Activity, MousePointerClick } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

// 認証が必要な管理画面のため、ビルド時の静的プリレンダリングを無効化し、
// リクエストごとにサーバーで動的レンダリングする
export const dynamic = 'force-dynamic';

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
}

interface Analytics {
  users: {
    total: number;
    todayNew: number;
    active7Days: number;
    byStatus: Array<{ accountStatus: string; _count: number }>;
  };
  parties: {
    total: number;
    open: number;
    todayCreated: number;
    established: number;
    todayEstablished: number;
    successRate: number;
    todaySuccessRate: number;
    byStatus: Array<{ partyStatus: string; _count: number }>;
    byTerminationReason: Array<{ terminationReason: string; _count: number }>;
    byGame: Array<{ gameTitle: string; _count: number }>;
    establishedByGame: Array<{ gameTitle: string; _count: number }>;
  };
  evaluations: {
    total: number;
    good: number;
    bad: number;
    goodRate: number;
    todayTotal: number;
  };
  access: {
    averageSessionDuration: number;
    topPages: Array<{ page: string; views: number }>;
  };
  uiEvents?: UIAnalytics;
}

export default function ReportsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/admin/analytics', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data.analytics);
      } else {
        toast.error('エラー', '統計データの取得に失敗しました');
      }
    } catch (_error) {
      toast.error('エラー', '統計データの取得に失敗しました');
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
    return <LoadingSpinner text="読み込み中..." fullScreen />;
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

  const getGameDisplayName = (gameId: string) => {
    // マスターデータから取得する方が良いが、管理者ページなので簡易的に保持
    // 実際の表示はマスターデータから取得することを推奨
    const names: Record<string, string> = {
      'Apex': 'Apex Legends',
      'VALO': 'VALORANT',
      'OW2': 'Overwatch 2'
    };
    return names[gameId] || gameId;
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
              <h1 className="text-3xl font-bold text-foreground mb-2">統計・レポート</h1>
              <p className="text-muted-foreground">サービス全体の統計データとアクセス分析を確認します</p>
            </div>
            <Button onClick={fetchAnalytics} disabled={loading} variant="outline">
              <Activity className="h-4 w-4 mr-2" />
              更新
            </Button>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner text="統計データを読み込んでいます..." size="lg" />
        ) : analytics ? (
          <div className="space-y-8">
            {/* リアルタイム概況 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                リアルタイム概況
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      登録ユーザー数
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-foreground">{analytics.users.total.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      今日: +{analytics.users.todayNew}人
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
                    <div className="text-3xl font-bold text-foreground">{analytics.users.active7Days.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      7日以内ログイン
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      オープンパーティ
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-foreground">{analytics.parties.open.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      募集中
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      今日の成立率
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-foreground">
                      {analytics.parties.todaySuccessRate.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {analytics.parties.todayEstablished}/{analytics.parties.todayCreated}件
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>


            {/* パーティ統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Gamepad2 className="h-5 w-5" />
                パーティ統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">概要</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">累計作成数</span>
                        <span className="text-lg font-semibold">{analytics.parties.total.toLocaleString()}件</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">累計成立数</span>
                        <span className="text-lg font-semibold">{analytics.parties.established.toLocaleString()}件</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">全体成立率</span>
                        <span className="text-lg font-semibold text-primary">{analytics.parties.successRate.toFixed(1)}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">ステータス別</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {analytics.parties.byStatus.map((status) => (
                        <div key={status.partyStatus} className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground capitalize">{status.partyStatus}</span>
                          <Badge variant="outline">{status._count.toLocaleString()}件</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">終了理由別</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {analytics.parties.byTerminationReason.map((reason) => (
                        <div key={reason.terminationReason} className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">
                            {reason.terminationReason === 'established'
                              ? '成立'
                              : reason.terminationReason === 'disbanded'
                                ? '解散'
                                : reason.terminationReason === 'cancelled'
                                  ? 'キャンセル'
                                  : reason.terminationReason === 'auto_cleanup'
                                    ? '自動解散'
                                    : reason.terminationReason}
                          </span>
                          <Badge variant="outline">{reason._count.toLocaleString()}件</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* ゲーム別統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                ゲーム別利用状況
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {analytics.parties.byGame.map((game) => {
                  const established = analytics.parties.establishedByGame.find(
                    (e) => e.gameTitle === game.gameTitle
                  );
                  const establishedCount = established?._count || 0;
                  const successRate = game._count > 0 ? (establishedCount / game._count) * 100 : 0;

                  return (
                    <Card key={game.gameTitle}>
                      <CardHeader>
                        <CardTitle className="text-base">{getGameDisplayName(game.gameTitle)}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">パーティ数</span>
                            <span className="font-semibold">{game._count.toLocaleString()}件</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">成立数</span>
                            <span className="font-semibold">{establishedCount.toLocaleString()}件</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">成立率</span>
                            <span className="font-semibold text-primary">{successRate.toFixed(1)}%</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* 評価統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Star className="h-5 w-5" />
                評価統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      総評価数
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-foreground">{analytics.evaluations.total.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      今日: {analytics.evaluations.todayTotal}件
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Good評価
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">{analytics.evaluations.good.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {analytics.evaluations.total > 0 
                        ? ((analytics.evaluations.good / analytics.evaluations.total) * 100).toFixed(1) 
                        : 0}%
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Bad評価
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-red-600">{analytics.evaluations.bad.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {analytics.evaluations.total > 0 
                        ? ((analytics.evaluations.bad / analytics.evaluations.total) * 100).toFixed(1) 
                        : 0}%
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Good率
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-primary">
                      {analytics.evaluations.goodRate.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      全体平均
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* ユーザー統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Users className="h-5 w-5" />
                ユーザー統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">アカウントステータス別</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {analytics.users.byStatus.map((status) => (
                        <div key={status.accountStatus} className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground capitalize">
                            {status.accountStatus === 'active' ? 'アクティブ' :
                             status.accountStatus === 'suspended' ? '一時停止' :
                             status.accountStatus === 'banned' ? '永久停止' : status.accountStatus}
                          </span>
                          <Badge variant="outline">{status._count.toLocaleString()}人</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* アクセス統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Activity className="h-5 w-5" />
                アクセス統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      平均セッション時間
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-cyan-600">
                      {analytics.access.averageSessionDuration > 0 
                        ? `${Math.floor(analytics.access.averageSessionDuration / 60)}分${Math.floor(analytics.access.averageSessionDuration % 60)}秒`
                        : '0秒'}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      過去30日間平均（GA4）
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
                          {analytics.uiEvents.rawEvents.map((event) => {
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
                                  {new Date(event.createdAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}
                                </td>
                                <td className="px-4 py-3 text-sm text-muted-foreground">
                                  {event.location || '-'}
                                </td>
                              </tr>
                            );
                          })}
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
                    <p className="text-muted-foreground">
                      UI操作イベントのデータがまだありません。<br />
                      ユーザーがUI操作を行うと、ここにデータが表示されます。
                    </p>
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
