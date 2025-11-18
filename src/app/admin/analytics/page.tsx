'use client';

import { Eye, TrendingUp, BarChart3, Calendar, Globe } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface AccessAnalytics {
  totalPageViews: number;
  uniqueVisitors: number;
  todayPageViews: number;
  topPages: Array<{ page: string; views: number }>;
  // 将来の機能用データ
  dailyStats: Array<{ date: string; views: number; visitors: number }>;
  hourlyStats: Array<{ hour: number; views: number }>;
  referrers: Array<{ source: string; count: number }>;
  deviceStats: Array<{ device: string; count: number }>;
}

export default function AccessAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AccessAnalytics | null>(null);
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
        setAnalytics(data.analytics.access);
      } else {
        toast.error('エラー', 'アクセス統計の取得に失敗しました');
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

  const getPageDisplayName = (page: string) => {
    const names: Record<string, string> = {
      '/': 'ホームページ',
      '/home/participating': '参加中パーティ',
      '/post/apex': 'Apex募集',
      '/post/valorant': 'VALORANT募集',
      '/post/ow2': 'Overwatch2募集',
      '/search': '検索',
      '/profile/edit': 'プロフィール編集',
      '/auth/login': 'ログイン',
      '/auth/register': '新規登録'
    };
    return names[page] || page;
  };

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
              <p className="text-muted-foreground">サイト全体のアクセス分析とページ別統計</p>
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
            {/* 概要統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                概要統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      総ページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-600">{analytics.totalPageViews.toLocaleString()}</div>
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
                    <div className="text-3xl font-bold text-green-600">{analytics.uniqueVisitors.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      過去30分（GA4）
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
                    <div className="text-3xl font-bold text-orange-600">{analytics.todayPageViews.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      本日
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      平均ページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-purple-600">
                      {analytics.uniqueVisitors > 0 ? (analytics.totalPageViews / analytics.uniqueVisitors).toFixed(1) : '0'}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      ユーザーあたり
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* 人気ページ */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Globe className="h-5 w-5" />
                人気ページ
              </h2>
              {analytics.topPages.length > 0 ? (
                <div className="grid gap-3">
                  {analytics.topPages.map((page, index) => (
                    <Card key={page.page} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                              <span className="text-sm font-bold text-primary">{index + 1}</span>
                            </div>
                            <div>
                              <div className="font-medium text-foreground">{getPageDisplayName(page.page)}</div>
                              <div className="text-sm text-muted-foreground font-mono">{page.page}</div>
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
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Eye className="h-16 w-16 mx-auto mb-4 opacity-50 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2 text-foreground">ベースライン測定中</h3>
                    <p className="text-muted-foreground mb-4">
                      YouTuber案件前のベースラインを測定中です。<br />
                      Vercel Analyticsがデータを収集するまでお待ちください。
                    </p>
                    <div className="text-sm text-muted-foreground">
                      <p>📊 現在の状況: データ収集中</p>
                      <p>🎯 YouTuber案件後の効果測定準備完了</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* 将来の機能予告 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                今後の機能
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="opacity-60">
                  <CardHeader>
                    <CardTitle className="text-base">日別統計</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">日別のアクセス数とユニークビジター数の推移</p>
                    <Badge variant="outline" className="mt-2">準備中</Badge>
                  </CardContent>
                </Card>

                <Card className="opacity-60">
                  <CardHeader>
                    <CardTitle className="text-base">時間別統計</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">時間帯別のアクセスパターン分析</p>
                    <Badge variant="outline" className="mt-2">準備中</Badge>
                  </CardContent>
                </Card>

                <Card className="opacity-60">
                  <CardHeader>
                    <CardTitle className="text-base">参照元分析</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">どこからアクセスされているかの分析</p>
                    <Badge variant="outline" className="mt-2">準備中</Badge>
                  </CardContent>
                </Card>

                <Card className="opacity-60">
                  <CardHeader>
                    <CardTitle className="text-base">デバイス分析</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">PC・スマホ・タブレット別の利用状況</p>
                    <Badge variant="outline" className="mt-2">準備中</Badge>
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
