'use client';

import { BarChart3, Users, Gamepad2, TrendingUp, Star, Activity, Eye } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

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
    totalPageViews: number;
    uniqueVisitors: number;
    todayPageViews: number;
    topPages: Array<{ page: string; views: number }>;
  };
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

  const getGameDisplayName = (gameId: string) => {
    const names: Record<string, string> = {
      'apex': 'Apex Legends',
      'valorant': 'VALORANT',
      'ow2': 'Overwatch 2'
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
              <p className="text-muted-foreground">サービス全体の統計データを確認します</p>
            </div>
            <Button onClick={fetchAnalytics} disabled={loading} variant="outline">
              <Activity className="h-4 w-4 mr-2" />
              更新
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">統計データを読み込んでいます...</p>
          </div>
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

            {/* アクセス統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Eye className="h-5 w-5" />
                アクセス統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      総ページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-600">{analytics.access.totalPageViews.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      累計
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      ユニークビジター
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">{analytics.access.uniqueVisitors.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      累計
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      今日のページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-orange-600">{analytics.access.todayPageViews.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      本日
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      人気ページ
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-foreground">
                      {analytics.access.topPages.length > 0 ? (
                        analytics.access.topPages[0]?.page || 'データなし'
                      ) : 'データなし'}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {analytics.access.topPages.length > 0 ? (
                        `${analytics.access.topPages[0]?.views || 0}回`
                      ) : ''}
                    </p>
                  </CardContent>
                </Card>
              </div>
              
              {/* 人気ページ一覧 */}
              {analytics.access.topPages.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-3 text-foreground">人気ページ TOP3</h3>
                  <div className="grid gap-3">
                    {analytics.access.topPages.map((page, index) => (
                      <Card key={page.page} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                                <span className="text-sm font-bold text-primary">{index + 1}</span>
                              </div>
                              <div>
                                <div className="font-medium text-foreground">{page.page}</div>
                                <div className="text-sm text-muted-foreground">
                                  {page.page === '/' ? 'ホームページ' :
                                   page.page === '/home/participating' ? '参加中パーティ' :
                                   page.page === '/post/apex' ? 'Apex募集' : page.page}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-primary">{page.views.toLocaleString()}</div>
                              <div className="text-xs text-muted-foreground">ページビュー</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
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
                            {reason.terminationReason === 'established' ? '成立' : 
                             reason.terminationReason === 'disbanded' ? '解散' : reason.terminationReason}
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
