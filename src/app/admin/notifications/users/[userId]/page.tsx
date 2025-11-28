'use client';

import { Bell, Shield, ArrowLeft, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
  priority: number;
  category?: string;
  metadata?: Record<string, unknown>;
  expiresAt?: string;
}

interface UserInfo {
  id: string;
  displayID: string;
  name: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function AdminUserNotificationsPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;
  const [user, setUser] = useState<UserInfo | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  const [isReadFilter, setIsReadFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  const getAuthToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(isReadFilter !== 'all' && { isRead: isReadFilter }),
        ...(categoryFilter !== 'all' && { category: categoryFilter }),
        ...(typeFilter !== 'all' && { type: typeFilter })
      });

      const response = await fetch(`/api/admin/notifications/users/${userId}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setNotifications(data.notifications);
        setPagination(data.pagination);
      } else {
        const errorData = await response.json();
        toast.error('エラー', errorData.error || '通知一覧の取得に失敗しました');
      }
    } catch (_error) {
      toast.error('エラー', '通知一覧の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [toast, userId, pagination.page, pagination.limit, isReadFilter, categoryFilter, typeFilter]);

  // 認証状態の確認と管理者権限チェック
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
  }, [isInitialized, userData, isAuthenticated]);

  // 通知一覧取得
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    if (userData?.account?.role !== 'admin') return;
    if (!userId) return;
    
    fetchNotifications();
  }, [userId, pagination.page, isReadFilter, categoryFilter, typeFilter, isInitialized, userData, isAuthenticated, fetchNotifications]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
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

  const getPriorityBadgeVariant = (priority: number) => {
    switch (priority) {
      case 1: return 'secondary';
      case 2: return 'default';
      case 3: return 'default';
      case 4: return 'destructive';
      default: return 'outline';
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
        <CommonHeader showBackButton={true} backTo="/admin/notifications" showBorder={true} />
      </header>
      <div className="pt-16 container mx-auto py-8 px-4">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/admin/notifications')}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              戻る
            </Button>
            <Bell className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold text-foreground">ユーザー通知一覧</h1>
              {user && (
                <p className="text-muted-foreground">
                  {user.name} (@{user.displayID})
                </p>
              )}
            </div>
          </div>
        </div>

        {/* フィルタ */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">既読状態</label>
                <Select value={isReadFilter} onValueChange={(value) => {
                  setIsReadFilter(value);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全て</SelectItem>
                    <SelectItem value="true">既読</SelectItem>
                    <SelectItem value="false">未読</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">カテゴリ</label>
                <Select value={categoryFilter} onValueChange={(value) => {
                  setCategoryFilter(value);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全て</SelectItem>
                    {Array.from(new Set(notifications.map(n => n.category).filter(Boolean))).map(cat => (
                      <SelectItem key={cat} value={cat || ''}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">タイプ</label>
                <Select value={typeFilter} onValueChange={(value) => {
                  setTypeFilter(value);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全て</SelectItem>
                    {Array.from(new Set(notifications.map(n => n.type))).map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 通知一覧 */}
        {loading ? (
          <LoadingSpinner text="通知一覧を読み込み中..." />
        ) : (
          <>
            <div className="mb-4">
              <p className="text-sm text-muted-foreground">
                検索結果: {pagination.total}件中 {((pagination.page - 1) * pagination.limit) + 1}-{Math.min(pagination.page * pagination.limit, pagination.total)}件を表示
              </p>
            </div>

            <div className="grid gap-4">
              {notifications.map((notification) => (
                <Card key={notification.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {/* ヘッダー情報 */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant={getPriorityBadgeVariant(notification.priority)}>
                              {getPriorityLabel(notification.priority)}
                            </Badge>
                            {notification.category && (
                              <Badge variant="outline">{notification.category}</Badge>
                            )}
                            <Badge variant="outline">{notification.type}</Badge>
                            {notification.isRead ? (
                              <Badge variant="default" className="bg-[hsl(var(--state-success-bg))] text-[hsl(var(--state-success-dark))]">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                既読
                              </Badge>
                            ) : (
                              <Badge variant="default" className="bg-[hsl(var(--state-warning-bg))] text-[hsl(var(--state-warning-dark))]">
                                <XCircle className="h-3 w-3 mr-1" />
                                未読
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-lg font-semibold mb-1">{notification.title}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{notification.body}</p>
                          <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3" />
                              <span>{formatDate(notification.createdAt)}</span>
                            </div>
                            {notification.expiresAt && (
                              <div className="flex items-center space-x-1">
                                <span>有効期限: {formatDate(notification.expiresAt)}</span>
                                {new Date(notification.expiresAt) < new Date() && (
                                  <Badge variant="destructive" className="ml-2">期限切れ</Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* リンクURL */}
                      {notification.linkUrl && (
                        <div className="bg-muted/50 p-3 rounded">
                          <p className="text-xs text-muted-foreground mb-1">リンクURL:</p>
                          <a
                            href={notification.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline break-all"
                          >
                            {notification.linkUrl}
                          </a>
                        </div>
                      )}

                      {/* メタデータ */}
                      {notification.metadata && Object.keys(notification.metadata).length > 0 && (
                        <div className="bg-muted/50 p-3 rounded">
                          <p className="text-xs text-muted-foreground mb-1">メタデータ:</p>
                          <pre className="text-xs text-muted-foreground whitespace-pre-wrap overflow-x-auto">
                            {JSON.stringify(notification.metadata, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ページネーション */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPagination(prev => ({ ...prev, page: prev.page - 1 }));
                  }}
                  disabled={pagination.page === 1}
                >
                  前へ
                </Button>
                <span className="text-sm text-muted-foreground">
                  {pagination.page} / {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPagination(prev => ({ ...prev, page: prev.page + 1 }));
                  }}
                  disabled={pagination.page === pagination.totalPages}
                >
                  次へ
                </Button>
              </div>
            )}

            {notifications.length === 0 && !loading && (
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="h-16 w-16 mx-auto mb-6 opacity-50" />
                <h2 className="text-xl font-semibold mb-4">通知が見つかりません</h2>
                <p className="mb-8 max-w-md mx-auto">
                  指定した条件に一致する通知がありません
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}


