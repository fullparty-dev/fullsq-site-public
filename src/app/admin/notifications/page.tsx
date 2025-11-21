'use client';

import { Bell, Shield, Search, User, BarChart3, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface NotificationStats {
  total: number;
  unread: number;
  read: number;
  expired: number;
  byCategory: Array<{ category: string; count: number }>;
  byType: Array<{ type: string; count: number }>;
  byPriority: Array<{ priority: number; count: number }>;
  byUser: Array<{
    userId: string;
    displayID: string;
    name: string;
    notificationCount: number;
  }>;
}

export default function AdminNotificationsPage() {
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [searchUserId, setSearchUserId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingUser, setLoadingUser] = useState(false);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  // 認証状態の確認と管理者権限チェック
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
  }, [isInitialized, userData, isAuthenticated]);

  // 統計情報取得
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    if (userData?.account?.role !== 'admin') return;
    
    fetchStats();
  }, [isInitialized, userData, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  const getAuthToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchStats = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/admin/notifications/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
      } else {
        toast.error('エラー', '統計情報の取得に失敗しました');
      }
    } catch (_error) {
      toast.error('エラー', '統計情報の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleUserSearch = async () => {
    if (!searchUserId.trim()) {
      toast.error('エラー', 'ユーザーIDを入力してください');
      return;
    }

    try {
      setLoadingUser(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      // ユーザーIDで検索（displayIDまたはID）
      const response = await fetch(`/api/admin/notifications/users/${searchUserId}?page=1&limit=10`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedUserId(data.user.id);
        toast.success('成功', `${data.user.displayID} (@${data.user.displayID}) の通知を表示しました`);
      } else {
        const errorData = await response.json();
        toast.error('エラー', errorData.error || 'ユーザーの通知取得に失敗しました');
      }
    } catch (_error) {
      toast.error('エラー', 'ユーザーの通知取得に失敗しました');
    } finally {
      setLoadingUser(false);
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 1: return '低';
      case 2: return '通常';
      case 3: return '高';
      case 4: return '緊急';
      default: return `優先度${priority}`;
    }
  };

  // 認証状態の初期化を待つ
  if (!isInitialized || (isAuthenticated && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <LoadingSpinner 
              text={!isInitialized ? '認証中...' : 'ユーザー情報取得中...'} 
              inCard 
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (userData?.account?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 text-destructive mb-4" />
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
      <div className="pt-16 container mx-auto py-8 px-4">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <Bell className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold text-foreground">通知管理</h1>
            </div>
            <Button
              onClick={() => window.location.href = '/admin/notifications/send'}
              className="flex items-center space-x-2"
            >
              <Bell className="h-4 w-4" />
              <span>通知を送信</span>
            </Button>
          </div>
          <p className="text-muted-foreground">
            通知の配信状況を確認し、ユーザー個別の通知状況を確認できます
          </p>
        </div>

        {/* ユーザー検索 */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Search className="h-5 w-5" />
              <span>ユーザー個別通知確認</span>
            </h2>
            <div className="flex space-x-2">
              <Input
                placeholder="ユーザーIDまたは表示IDを入力"
                value={searchUserId}
                onChange={(e) => setSearchUserId(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleUserSearch()}
                className="flex-1"
              />
              <Button onClick={handleUserSearch} disabled={loadingUser}>
                {loadingUser ? '検索中...' : '検索'}
              </Button>
            </div>
            {selectedUserId && (
              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => window.location.href = `/admin/notifications/users/${selectedUserId}`}
                  className="flex items-center space-x-2"
                >
                  <span>詳細を表示</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 統計情報 */}
        {loading ? (
          <LoadingSpinner text="統計情報を読み込み中..." />
        ) : stats ? (
          <>
            {/* 全体統計 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">総通知数</p>
                      <p className="text-2xl font-bold">{stats.total.toLocaleString()}</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-primary opacity-50" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">未読通知</p>
                      <p className="text-2xl font-bold text-[hsl(var(--state-warning))]">
                        {stats.unread.toLocaleString()}
                      </p>
                    </div>
                    <Bell className="h-8 w-8 text-[hsl(var(--state-warning))] opacity-50" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">既読通知</p>
                      <p className="text-2xl font-bold text-[hsl(var(--state-success))]">
                        {stats.read.toLocaleString()}
                      </p>
                    </div>
                    <Bell className="h-8 w-8 text-[hsl(var(--state-success))] opacity-50" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">期限切れ</p>
                      <p className="text-2xl font-bold text-muted-foreground">
                        {stats.expired.toLocaleString()}
                      </p>
                    </div>
                    <Bell className="h-8 w-8 text-muted-foreground opacity-50" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* カテゴリ別統計 */}
            {stats.byCategory.length > 0 && (
              <Card className="mb-6">
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4">カテゴリ別統計</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {stats.byCategory.map((item) => (
                      <div key={item.category} className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">{item.category}</p>
                        <p className="text-xl font-bold">{item.count.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* タイプ別統計 */}
            {stats.byType.length > 0 && (
              <Card className="mb-6">
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4">タイプ別統計</h2>
                  <div className="space-y-2">
                    {stats.byType.map((item) => (
                      <div key={item.type} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                        <span className="font-medium">{item.type}</span>
                        <Badge variant="outline">{item.count.toLocaleString()}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 優先度別統計 */}
            {stats.byPriority.length > 0 && (
              <Card className="mb-6">
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4">優先度別統計</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {stats.byPriority.map((item) => (
                      <div key={item.priority} className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">
                          {getPriorityLabel(item.priority)}
                        </p>
                        <p className="text-xl font-bold">{item.count.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ユーザー別統計（上位20件） */}
            {stats.byUser.length > 0 && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                    <User className="h-5 w-5" />
                    <span>通知数が多いユーザー（上位20件）</span>
                  </h2>
                  <div className="space-y-2">
                    {stats.byUser.map((user) => (
                      <div
                        key={user.userId}
                        className="flex items-center justify-between p-3 bg-muted/50 rounded hover:bg-muted transition-colors cursor-pointer"
                        onClick={() => {
                          setSearchUserId(user.userId);
                          setSelectedUserId(user.userId);
                          window.location.href = `/admin/notifications/users/${user.userId}`;
                        }}
                      >
                        <div className="flex items-center space-x-3">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-muted-foreground">@{user.displayID}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{user.notificationCount.toLocaleString()}件</Badge>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">統計情報の取得に失敗しました</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}


