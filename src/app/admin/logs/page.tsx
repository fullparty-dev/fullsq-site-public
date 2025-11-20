'use client';

export const dynamic = 'force-dynamic';

import { Shield, Calendar, User, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface AdminLog {
  id: string;
  adminId: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
  admin: {
    id: string;
    displayID: string;
    name: string;
  };
}

interface Pagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    totalCount: 0,
    totalPages: 0
  });
  const [actionFilter, setActionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();


  // 認証状態の確認と管理者権限チェック
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    // 管理者権限チェック
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
  }, [isInitialized, userData, isAuthenticated]);

  // ログ一覧取得（認証状態とは独立して実行）
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    if (userData?.account?.role !== 'admin') return;
    
    const fetchLogs = async () => {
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
          ...(actionFilter !== 'all' && { action: actionFilter })
        });

        const response = await fetch(`/api/admin/logs?${params}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setLogs(data.logs);
          setPagination(data.pagination);
        } else {
          toast.error('エラー', 'ログ一覧の取得に失敗しました');
        }
      } catch (_error) {
        toast.error('エラー', 'ログ一覧の取得に失敗しました');
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [pagination.page, actionFilter, isInitialized, userData, isAuthenticated, pagination.limit]); // eslint-disable-line react-hooks/exhaustive-deps

  const getAuthToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getActionBadgeVariant = (action: string) => {
    if (action.includes('delete')) return 'destructive';
    if (action.includes('auto_cleanup')) return 'secondary';
    if (action.includes('cancel')) return 'secondary';
    if (action.includes('create') || action.includes('update')) return 'default';
    if (action.includes('list') || action.includes('view')) return 'secondary';
    return 'outline';
  };

  const getActionDisplayName = (action: string) => {
    switch (action) {
      case 'party_auto_cleanup':
        return '自動解散';
      case 'party_cancel':
        return 'パーティキャンセル';
      case 'party_delete':
        return 'パーティ物理削除';
      case 'admin_user_delete':
        return 'DBユーザー削除';
      case 'admin_auth_user_delete':
        return 'Supabase Authユーザー削除';
      case 'admin_complete_verification':
        return 'Supabase Authユーザー強制認証完了';
      case 'admin_user_ban':
        return 'ユーザー永久停止';
      case 'admin_user_unban':
        return 'ユーザー解除';
      default:
        return action;
    }
  };

  const getResourceBadgeColor = (resource: string) => {
    switch (resource) {
      case 'users':
      case 'user':
        return 'bg-[hsl(var(--state-info-bg))] text-[hsl(var(--state-info-dark))] border-[hsl(var(--state-info-border))]';
      case 'parties':
      case 'party':
        return 'bg-[hsl(var(--state-success-bg))] text-[hsl(var(--state-success-dark))] border-[hsl(var(--state-success-border))]';
      case 'admin_logs':
        return 'bg-[hsl(var(--theme-card-inner))] text-[hsl(var(--theme-foreground))] border-[hsl(var(--theme-border))]';
      default:
        return '';
    }
  };



  // 認証状態の初期化を待つ
  if (!isInitialized || (isAuthenticated && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <h2 className="text-xl font-semibold mb-2 text-foreground">
                {!isInitialized ? '認証中...' : 'ユーザー情報取得中...'}
              </h2>
              <p className="text-muted-foreground">
                {!isInitialized ? '認証状態を確認しています' : 'ユーザー情報を読み込んでいます'}
              </p>
            </div>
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
          <div className="flex items-center space-x-3 mb-4">
            <Activity className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">管理者ログ</h1>
          </div>
          <p className="text-muted-foreground">
            管理者による操作履歴を確認できます
          </p>
        </div>

        {/* アクション絞り込み */}
        <div className="mb-6">
          <div className="max-w-md">
            <Select value={actionFilter} onValueChange={(value) => {
              setActionFilter(value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}>
              <SelectTrigger>
                <SelectValue placeholder="アクションで絞り込み" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全て</SelectItem>
                <SelectItem value="party_auto_cleanup">自動解散</SelectItem>
                <SelectItem value="party_cancel">パーティキャンセル</SelectItem>
                <SelectItem value="party_delete">パーティ物理削除</SelectItem>
                <SelectItem value="admin_user_delete">DBユーザー削除</SelectItem>
                <SelectItem value="admin_auth_user_delete">Supabase Authユーザー削除</SelectItem>
                <SelectItem value="admin_complete_verification">Supabase Authユーザー強制認証完了</SelectItem>
                <SelectItem value="admin_user_ban">ユーザー永久停止</SelectItem>
                <SelectItem value="admin_user_unban">ユーザー解除</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ログ一覧 */}
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">読み込み中...</p>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="text-sm text-muted-foreground">
                検索結果: {pagination.totalCount}件中 {((pagination.page - 1) * pagination.limit) + 1}-{Math.min(pagination.page * pagination.limit, pagination.totalCount)}件を表示
              </p>
            </div>

            <div className="grid gap-4">
              {logs.map((log) => (
                <Card key={log.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {/* ヘッダー情報 */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-primary/10 rounded-lg">
                            <Shield className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2 mb-1">
                              <Badge variant={getActionBadgeVariant(log.action)}>
                                {getActionDisplayName(log.action)}
                              </Badge>
                              <Badge 
                                variant="outline" 
                                className={getResourceBadgeColor(log.resource)}
                              >
                                {log.resource}
                              </Badge>
                              {log.resourceId && (
                                <Badge variant="outline" className="bg-[hsl(var(--system-gray-100))] text-[hsl(var(--system-gray-800))] border-[hsl(var(--system-gray-300))]">
                                  ID: {log.resourceId}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                              <div className="flex items-center space-x-1">
                                <User className="h-4 w-4" />
                                <span>@{log.admin.displayID}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Calendar className="h-4 w-4" />
                                <span>{formatDate(log.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 詳細情報 */}
                      {log.details && (
                        <div className="bg-muted/50 p-4 rounded-lg">
                          <h4 className="text-sm font-medium mb-2">詳細情報</h4>
                          <pre className="text-xs text-muted-foreground whitespace-pre-wrap overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </div>
                      )}

                      {/* 理由 */}
                      {log.reason && (
                        <div className="bg-[hsl(var(--state-warning-bg))] border border-[hsl(var(--state-warning-border))] p-4 rounded-lg">
                          <h4 className="text-sm font-medium text-[hsl(var(--state-warning-dark))] mb-1">
                            {log.action.includes('unban') ? '解除理由' : 
                             log.action.includes('ban') ? 'BAN理由' : 
                             log.action.includes('auto_cleanup') ? '自動解散理由' :
                             log.action.includes('cancel') ? 'キャンセル理由' :
                             log.action.includes('delete') ? '削除理由' : '理由'}
                          </h4>
                          <p className="text-sm text-[hsl(var(--state-warning))]">{log.reason}</p>
                        </div>
                      )}

                      {/* 技術情報 */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted-foreground">
                        {log.ipAddress && (
                          <div>
                            <span className="font-medium">IPアドレス:</span> {log.ipAddress}
                          </div>
                        )}
                        {log.userAgent && (
                          <div className="md:col-span-2">
                            <span className="font-medium">ユーザーエージェント:</span> {log.userAgent}
                          </div>
                        )}
                      </div>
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

            {logs.length === 0 && !loading && (
              <div className="text-center py-12 text-muted-foreground">
                <Activity className="h-16 w-16 mx-auto mb-6 opacity-50" />
                <h2 className="text-xl font-semibold mb-4">ログが見つかりません</h2>
                <p className="mb-8 max-w-md mx-auto">
                  指定した条件に一致するログがありません
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
