'use client';

import { BarChart3, TrendingUp, Activity } from 'lucide-react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

// 認証が必要な管理画面のため、ビルド時の静的プリレンダリングを無効化し、
// リクエストごとにサーバーで動的レンダリングする
export const dynamic = 'force-dynamic';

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
    totalSessions: number;
    uniqueVisitors: number;
    todayPageViews: number;
    todaySessions: number;
    averageSessionDuration: number;
    dailyStats: Array<{ date: string; pageViews: number; sessions: number; activeUsers: number }>;
    dailyUserCounts: Array<{ date: string; count: number }>;
    topPages: Array<{ page: string; views: number }>;
  };
}

export default function ReportsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();
  const fetchAnalyticsRef = useRef<(() => Promise<void>) | null>(null);

  const fetchAnalytics = useCallback(async () => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // toastは安定しているため依存配列から除外

  // fetchAnalyticsの最新バージョンを保持
  fetchAnalyticsRef.current = fetchAnalytics;

  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    
    // useRefで保持した最新のfetchAnalyticsを使用
    fetchAnalyticsRef.current?.();
  }, [isInitialized, userData, isAuthenticated]); // fetchAnalyticsを依存配列から除外

  if (!isInitialized || (isAuthenticated && userData === null)) {
    return <LoadingSpinner text="読み込み中..." fullScreen />;
  }

  if (userData?.account?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2 text-white">アクセス拒否</h2>
          <p className="text-white">管理者権限が必要です</p>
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
              <h1 className="text-3xl font-bold text-white mb-2">統計・レポート</h1>
              <p className="text-white">サービス全体の統計データとアクセス分析を確認します</p>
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
            {/* 全期間統計 */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                全期間統計
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      累積ページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-400">{analytics.access.totalPageViews.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      全期間（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      累積セッション数
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-indigo-400">{analytics.access.totalSessions.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      全期間（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      登録ユーザー数
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-white">{analytics.users.total.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      今日: +{analytics.users.todayNew}人
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      アクティブユーザー（リアルタイム）
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-400">{analytics.access.uniqueVisitors.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      過去30分（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      本日のページビュー
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-orange-400">{analytics.access.todayPageViews.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      今日（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      本日のセッション数
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-purple-400">{analytics.access.todaySessions.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      今日（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      平均セッション時間
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-cyan-400">
                      {analytics.access.averageSessionDuration > 0 
                        ? `${Math.floor(analytics.access.averageSessionDuration / 60)}分${Math.floor(analytics.access.averageSessionDuration % 60)}秒`
                        : '0秒'}
                    </div>
                    <p className="text-xs text-white mt-1">
                      過去30日間平均（GA4）
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      オープンパーティ
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-white">{analytics.parties.open.toLocaleString()}</div>
                    <p className="text-xs text-white mt-1">
                      募集中
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-white">
                      今日の成立率
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-white">
                      {analytics.parties.todaySuccessRate.toFixed(1)}%
                    </div>
                    <p className="text-xs text-white mt-1">
                      {analytics.parties.todayEstablished}/{analytics.parties.todayCreated}件
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* 過去1ヶ月間のグラフ */}
            {analytics.access.dailyStats && analytics.access.dailyStats.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  過去1ヶ月間の推移
              </h2>
                <div className="grid grid-cols-1 gap-6">
                  {/* ページビューグラフ */}
                <Card>
                  <CardHeader>
                      <CardTitle className="text-base text-white">ページビュー</CardTitle>
                  </CardHeader>
                  <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart
                          data={analytics.access.dailyStats.map(stat => ({
                            ...stat,
                            date: new Date(stat.date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })
                          }))}
                          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" opacity={0.3} />
                          <XAxis 
                            dataKey="date" 
                            className="text-xs text-white"
                            stroke="#ffffff"
                            tick={{ fill: '#ffffff' }}
                          />
                          <YAxis 
                            className="text-xs text-white"
                            stroke="#ffffff"
                            tick={{ fill: '#ffffff' }}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                              color: '#ffffff'
                            }}
                            formatter={(value: number) => value.toLocaleString()}
                            labelStyle={{ color: '#ffffff' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="pageViews" 
                            stroke="#60a5fa" 
                            strokeWidth={2}
                            name="ページビュー"
                            dot={{ r: 4, fill: '#60a5fa' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                  </CardContent>
                </Card>

                  {/* セッション数グラフ */}
                <Card>
                  <CardHeader>
                      <CardTitle className="text-base text-white">セッション数</CardTitle>
                  </CardHeader>
                  <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart
                          data={analytics.access.dailyStats.map(stat => ({
                            ...stat,
                            date: new Date(stat.date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })
                          }))}
                          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" opacity={0.3} />
                          <XAxis 
                            dataKey="date" 
                            className="text-xs text-white"
                            stroke="#ffffff"
                            tick={{ fill: '#ffffff' }}
                          />
                          <YAxis 
                            className="text-xs text-white"
                            stroke="#ffffff"
                            tick={{ fill: '#ffffff' }}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                              color: '#ffffff'
                            }}
                            formatter={(value: number) => value.toLocaleString()}
                            labelStyle={{ color: '#ffffff' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="sessions" 
                            stroke="#a78bfa" 
                            strokeWidth={2}
                            name="セッション数"
                            dot={{ r: 4, fill: '#a78bfa' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                  </CardContent>
                </Card>

                  {/* 登録者数グラフ */}
                  {analytics.access.dailyUserCounts && analytics.access.dailyUserCounts.length > 0 && (
                <Card>
                      <CardHeader>
                        <CardTitle className="text-base text-white">登録者数</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                          <LineChart
                            data={analytics.access.dailyUserCounts.map(stat => ({
                              ...stat,
                              date: new Date(stat.date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })
                            }))}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" opacity={0.3} />
                            <XAxis 
                              dataKey="date" 
                              className="text-xs text-white"
                              stroke="#ffffff"
                              tick={{ fill: '#ffffff' }}
                            />
                            <YAxis 
                              className="text-xs text-white"
                              stroke="#ffffff"
                              tick={{ fill: '#ffffff' }}
                            />
                            <Tooltip 
                              contentStyle={{
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                                color: '#ffffff'
                              }}
                              formatter={(value: number) => value.toLocaleString()}
                              labelStyle={{ color: '#ffffff' }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="count" 
                              stroke="#4ade80" 
                              strokeWidth={2}
                              name="登録者数"
                              dot={{ r: 4, fill: '#4ade80' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  )}
                    </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-white">データがありません</p>
          </div>
        )}
      </div>
    </div>
  );
}
