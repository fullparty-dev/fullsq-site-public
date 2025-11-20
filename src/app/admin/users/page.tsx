'use client';

export const dynamic = 'force-dynamic';

import { Search, Trash2, User, AlertTriangle, Database, Users, CheckCircle, RefreshCw, BarChart3, Ban, Unlock } from 'lucide-react';
import { useState, useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface AdminUser {
  id: string;
  displayID: string;
  name: string;
  createdAt: string;
  accountStatus: string;
  role: string;
  loginCount: number;
  lastLoginAt?: string;
  hostedPartyCount: number;
  joinedPartyCount: number;
  reputationScore: number;
  deletedAt?: string;
}

interface AuthUser {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt?: string;
  emailConfirmedAt?: string;
  isIncomplete: boolean;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [authUsers, setAuthUsers] = useState<AuthUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<AdminUser[]>([]);
  const [filteredAuthUsers, setFilteredAuthUsers] = useState<AuthUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'database' | 'auth'>('database');
  const [sortBy, setSortBy] = useState<'createdAt' | 'reputationScore'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [selectedAuthUser, setSelectedAuthUser] = useState<AuthUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [completingVerification, setCompletingVerification] = useState(false);
  const [syncChecking, setSyncChecking] = useState(false);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [banning, setBanning] = useState(false);
  const [banAction, setBanAction] = useState<'ban' | 'unban'>('ban');
  const [banReason, setBanReason] = useState('');
  const [syncStatus, setSyncStatus] = useState<{
    authTotal: number;
    dbTotal: number;
    incomplete: number;
    dbOnlyUsers: AdminUser[];
    authOnlyUsers: AuthUser[];
  } | null>(null);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  // ユーザー一覧取得
  useEffect(() => {
    if (!isInitialized || !userData) return;
    
    fetchUsers();
    fetchAuthUsers();
  }, [isInitialized, userData]); // eslint-disable-line react-hooks/exhaustive-deps

  // 検索フィルタリングとソート
  useEffect(() => {
    const filtered = users.filter(user =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.displayID.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // ソート
    const sorted = [...filtered].sort((a, b) => {
      let aValue: number, bValue: number;
      
      if (sortBy === 'createdAt') {
        aValue = new Date(a.createdAt).getTime();
        bValue = new Date(b.createdAt).getTime();
      } else if (sortBy === 'reputationScore') {
        aValue = a.reputationScore;
        bValue = b.reputationScore;
      } else {
        aValue = 0;
        bValue = 0;
      }
      
      if (sortOrder === 'asc') {
        return aValue - bValue;
      } else {
        return bValue - aValue;
      }
    });

    setFilteredUsers(sorted);

    const filteredAuth = authUsers.filter(user =>
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredAuthUsers(filteredAuth);
  }, [users, authUsers, searchTerm, sortBy, sortOrder]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users);
      } else {
        toast.error('エラー', 'ユーザー一覧の取得に失敗しました');
      }
    } catch {
      toast.error('エラー', 'ユーザー一覧の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuthUsers = async () => {
    try {
      const response = await fetch('/api/admin/auth-users', {
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAuthUsers(data.users);
      } else {
        // エラーログは既にtoastで表示されるため、console.logは不要
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
    }
  };

  const handleDeleteUser = (user: AdminUser) => {
    setSelectedUser(user);
    setSelectedAuthUser(null);
    setDeleteDialogOpen(true);
  };

  const handleDeleteAuthUser = (user: AuthUser) => {
    setSelectedAuthUser(user);
    setSelectedUser(null);
    setDeleteDialogOpen(true);
  };

  const handleCompleteVerification = async (user: AuthUser) => {
    if (!user.isIncomplete) {
      toast.error('エラー', 'このユーザーは既に登録完了しています');
      return;
    }

    setCompletingVerification(true);
    
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/admin/complete-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUserId: user.id,
        }),
      });

      if (response.ok) {
        await response.json();
        toast.success('完了', `${user.email}の認証&ユーザー作成が完了しました`);
        fetchUsers();
        fetchAuthUsers();
      } else {
        const error = await response.json();
        toast.error('失敗', error.error || '認証&ユーザー作成に失敗しました');
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('エラー', '認証&ユーザー作成中にエラーが発生しました');
    } finally {
      setCompletingVerification(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedUser && !selectedAuthUser) return;

    try {
      setDeleting(true);
      
      let response;
      if (selectedUser) {
        // データベースユーザーの削除
        response = await fetch(`/api/admin/users/${selectedUser.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${await getAuthToken()}`,
          },
        });
      } else if (selectedAuthUser) {
        // Supabase Authユーザーの削除
        response = await fetch(`/api/admin/auth-users/${selectedAuthUser.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${await getAuthToken()}`,
          },
        });
      }

      if (response && response.ok) {
        const targetName = selectedUser?.name || selectedAuthUser?.email || 'ユーザー';
        toast.success('削除完了', `${targetName}のアカウントを削除しました`);
        fetchUsers();
        fetchAuthUsers();
        setDeleteDialogOpen(false);
        setSelectedUser(null);
        setSelectedAuthUser(null);
      } else if (response) {
        const error = await response.json();
        toast.error('削除失敗', error.message || 'ユーザーの削除に失敗しました');
      }
    } catch {
      toast.error('削除失敗', 'ユーザーの削除に失敗しました');
    } finally {
      setDeleting(false);
    }
  };

  const getAuthToken = async () => {
    // 認証トークンを取得する処理
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const openBanDialog = (user: AdminUser, action: 'ban' | 'unban') => {
    setSelectedUser(user);
    setBanAction(action);
    setBanReason('');
    setBanDialogOpen(true);
  };

  const confirmBan = async () => {
    if (!selectedUser) return;

    try {
      setBanning(true);
      
      const response = await fetch(`/api/admin/users/${selectedUser.id}/ban`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: banAction,
          reason: banReason
        }),
      });

      if (response.ok) {
        const actionText = banAction === 'ban' ? 'BAN' : '解除';
        toast.success('完了', `${selectedUser.name}を${actionText}しました`);
        fetchUsers();
        setBanDialogOpen(false);
        setSelectedUser(null);
        setBanReason('');
      } else {
        const error = await response.json();
        toast.error('失敗', error.error || 'BAN操作に失敗しました');
      }
    } catch {
      toast.error('エラー', 'BAN操作中にエラーが発生しました');
    } finally {
      setBanning(false);
    }
  };

  const checkUserSync = async () => {
    try {
      setSyncChecking(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      // 両方のAPIを並行で呼び出し
      const [authResponse, dbResponse] = await Promise.all([
        fetch('/api/admin/auth-users', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/admin/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (!authResponse.ok || !dbResponse.ok) {
        toast.error('エラー', 'API呼び出しに失敗しました');
        return;
      }

      const authData = await authResponse.json();
      const dbData = await dbResponse.json();

      // 不一致ユーザーを特定
      const authIds = new Set(authData.users.map((u: AuthUser) => u.id));
      const dbIds = new Set(dbData.users.map((u: AdminUser) => u.id));

      const dbOnlyUsers = dbData.users.filter((u: AdminUser) => !authIds.has(u.id));
      const authOnlyUsers = authData.users.filter((u: AuthUser) => !dbIds.has(u.id));

      const status = {
        authTotal: authData.total,
        dbTotal: dbData.total,
        incomplete: authData.incomplete,
        dbOnlyUsers,
        authOnlyUsers
      };

      setSyncStatus(status);

      // 結果をトーストで表示
      const diff = Math.abs(authData.total - dbData.total);
      if (diff === 0) {
        toast.success('同期チェック完了', 'ユーザー同期は正常です！');
      } else {
        toast.error('同期チェック完了', `差分が${diff}人見つかりました。詳細を確認してください。`);
      }

    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('エラー', '同期チェック中にエラーが発生しました');
    } finally {
      setSyncChecking(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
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

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/admin" showBorder={true} />
      </header>
      <div className="pt-16 container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 text-foreground">ユーザー管理</h1>
        <p className="text-muted-foreground">アカウントの管理と削除を行います</p>
      </div>

      {/* タブ */}
      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'database' | 'auth')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="database" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              データベース ({users.length})
            </TabsTrigger>
            <TabsTrigger value="auth" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Supabase Auth ({authUsers.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* 同期チェックボタン */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              onClick={checkUserSync}
              disabled={syncChecking}
              variant="outline"
              className="flex items-center gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              {syncChecking ? '同期チェック中...' : 'ユーザー同期チェック'}
              {syncChecking && <RefreshCw className="h-4 w-4 animate-spin" />}
            </Button>
            
            {syncStatus && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">同期状況:</span>
                <Badge variant={syncStatus.authTotal === syncStatus.dbTotal ? 'default' : 'destructive'}>
                  {syncStatus.authTotal === syncStatus.dbTotal ? '正常' : `差分${Math.abs(syncStatus.authTotal - syncStatus.dbTotal)}人`}
                </Badge>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 同期チェック結果 */}
      {syncStatus && (
        <div className="mb-6 p-4 border rounded-lg bg-muted/50">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            同期チェック結果
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-[hsl(var(--state-info))]">{syncStatus.authTotal}</div>
              <div className="text-sm text-muted-foreground">Supabase Auth</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-[hsl(var(--state-success))]">{syncStatus.dbTotal}</div>
              <div className="text-sm text-muted-foreground">データベース</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-[hsl(var(--state-warning))]">{syncStatus.incomplete}</div>
              <div className="text-sm text-muted-foreground">不完全</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-[hsl(var(--state-error))]">{Math.abs(syncStatus.authTotal - syncStatus.dbTotal)}</div>
              <div className="text-sm text-muted-foreground">差分</div>
            </div>
          </div>

          {syncStatus.dbOnlyUsers.length > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-[hsl(var(--state-error))] mb-2">
                ⚠️ DBにあってSupabase Authにないユーザー ({syncStatus.dbOnlyUsers.length}人)
              </h4>
              <div className="space-y-1">
                {syncStatus.dbOnlyUsers.map((user) => (
                  <div key={user.id} className="text-sm bg-[hsl(var(--state-error-bg))] p-2 rounded border-l-4 border-[hsl(var(--state-error-border))]">
                    <span className="font-medium">{user.displayID}</span> ({user.name}) - 
                    <span className="text-muted-foreground ml-1">
                      {user.deletedAt ? '削除済み' : 'アクティブ'} | 
                      作成: {formatDate(user.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {syncStatus.authOnlyUsers.length > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-[hsl(var(--state-warning))] mb-2">
                ⚠️ Supabase AuthにあってDBにないユーザー ({syncStatus.authOnlyUsers.length}人)
              </h4>
              <div className="space-y-1">
                {syncStatus.authOnlyUsers.map((user) => (
                  <div key={user.id} className="text-sm bg-[hsl(var(--state-warning-bg))] p-2 rounded border-l-4 border-[hsl(var(--state-warning-border))]">
                    <span className="font-medium">{user.email}</span> - 
                    <span className="text-muted-foreground ml-1">
                      {user.emailConfirmedAt ? '認証済み' : '未認証'} | 
                      作成: {formatDate(user.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {syncStatus.dbOnlyUsers.length === 0 && syncStatus.authOnlyUsers.length === 0 && (
            <div className="text-center text-[hsl(var(--state-success))] font-medium">
              ✅ ユーザー同期は正常です！
            </div>
          )}
        </div>
      )}

      {/* 検索バーとソート */}
      <div className="mb-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder={activeTab === 'database' ? "名前、表示IDで検索..." : "メールアドレス、ユーザーIDで検索..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        {activeTab === 'database' && (
          <div className="flex space-x-2">
            <Button
              variant={sortBy === 'createdAt' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                if (sortBy === 'createdAt') {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortBy('createdAt');
                  setSortOrder('desc');
                }
              }}
            >
              作成日時 {sortBy === 'createdAt' && (sortOrder === 'asc' ? '↑' : '↓')}
            </Button>
            <Button
              variant={sortBy === 'reputationScore' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                if (sortBy === 'reputationScore') {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortBy('reputationScore');
                  setSortOrder('desc');
                }
              }}
            >
              評価スコア {sortBy === 'reputationScore' && (sortOrder === 'asc' ? '↑' : '↓')}
            </Button>
          </div>
        )}
      </div>

      {/* ユーザー一覧 */}
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">読み込み中...</p>
        </div>
      ) : (
        <>
          {activeTab === 'database' && (
            <div className="grid gap-4">
              {filteredUsers.map((user) => (
                <Card key={user.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                          <User className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <h3 className="font-semibold">{user.name}</h3>
                            <Badge 
                              variant={user.role === 'admin' ? 'destructive' : 'secondary'}
                              className={user.role === 'admin' ? 'bg-[hsl(var(--state-error-bg))] text-[hsl(var(--state-error-dark))] border-[hsl(var(--state-error-border))]' : ''}
                            >
                              {user.role}
                            </Badge>
                            <Badge 
                              variant={user.accountStatus === 'active' ? 'secondary' : 'outline'}
                              className={
                                            user.accountStatus === 'active' ? 'bg-[hsl(var(--state-success-bg))] text-[hsl(var(--state-success-dark))] border-[hsl(var(--state-success-border))]' :
user.accountStatus === 'withdrawn' ? 'bg-[hsl(var(--system-gray-100))] text-[hsl(var(--system-gray-800))] border-[hsl(var(--system-gray-200))]' : ''
                              }
                            >
                              {user.accountStatus}
                            </Badge>
                            {user.deletedAt && (
                              <Badge variant="outline" className="bg-[hsl(var(--system-gray-100))] text-[hsl(var(--system-gray-600))] border-[hsl(var(--system-gray-100))]">
                                退会済み
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            @{user.displayID}
                          </p>
                          <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                            <span>作成: {formatDate(user.createdAt)}</span>
                            <span>ログイン: {user.loginCount}回</span>
                            <span>パーティ主催: {user.hostedPartyCount}回</span>
                            <span>パーティ参加: {user.joinedPartyCount}回</span>
                            <span className={`font-medium ${
                                          user.reputationScore > 0 ? 'text-[hsl(var(--state-success))]' :
user.reputationScore < 0 ? 'text-[hsl(var(--state-error))]' : 'text-[hsl(var(--system-gray-600))]'
                            }`}>
                              評価スコア: {user.reputationScore}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {user.accountStatus === 'active' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openBanDialog(user, 'ban')}
                            className="flex items-center space-x-1 text-[hsl(var(--state-error))] border-[hsl(var(--state-error-border))] hover:bg-[hsl(var(--state-error-bg))]"
                          >
                            <Ban className="h-4 w-4" />
                            <span>BAN</span>
                          </Button>
                        )}
                        {user.accountStatus === 'banned' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openBanDialog(user, 'unban')}
                            className="flex items-center space-x-1 text-[hsl(var(--state-success))] border-[hsl(var(--state-success-border))] hover:bg-[hsl(var(--state-success-bg))]"
                          >
                            <Unlock className="h-4 w-4" />
                            <span>解除</span>
                          </Button>
                        )}
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteUser(user)}
                          className="flex items-center space-x-1"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>削除</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'auth' && (
            <div className="grid gap-4">
              {filteredAuthUsers.map((user) => (
                <Card key={user.id} className={`hover:shadow-md transition-shadow ${user.isIncomplete ? 'border-[hsl(var(--state-warning-border))] bg-[hsl(var(--state-warning-bg))]' : ''}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${user.isIncomplete ? 'bg-[hsl(var(--state-warning-bg))]' : 'bg-primary/10'}`}>
                          <Users className={`h-6 w-6 ${user.isIncomplete ? 'text-[hsl(var(--state-warning))]' : 'text-primary'}`} />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <h3 className="font-semibold">{user.email}</h3>
                            {user.isIncomplete && (
                              <Badge variant="outline" className="bg-[hsl(var(--state-warning-bg))] text-[hsl(var(--state-warning-dark))] border-[hsl(var(--state-warning-border))]">
                                登録未完了
                              </Badge>
                            )}
                            {user.emailConfirmedAt && (
                              <Badge variant="outline" className="bg-[hsl(var(--state-info-bg))] text-[hsl(var(--state-info-dark))] border-[hsl(var(--state-info-border))]">
                                メール確認済み
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            ID: {user.id}
                          </p>
                          <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                            <span>作成: {formatDate(user.createdAt)}</span>
                            {user.lastSignInAt && (
                              <span>最終ログイン: {formatDate(user.lastSignInAt)}</span>
                            )}
                            {user.emailConfirmedAt && (
                              <span>確認日: {formatDate(user.emailConfirmedAt)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {user.isIncomplete && (
                        <div className="flex space-x-2">
                          <Button
                            variant="default"
                            size="sm"
                            className="bg-[hsl(var(--state-success))] text-[hsl(var(--ui-white))] hover:bg-[hsl(var(--state-success))]/90"
                            onClick={() => handleCompleteVerification(user)}
                            disabled={completingVerification}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            <span>{completingVerification ? '処理中...' : '認証&ユーザー作成'}</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[hsl(var(--state-warning))] border-[hsl(var(--state-warning-border))] hover:bg-[hsl(var(--state-warning-bg))]"
                            onClick={() => handleDeleteAuthUser(user)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            <span>削除</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* 削除確認ダイアログ */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-[hsl(var(--state-error))]" />
              <span>アカウント削除の確認</span>
            </DialogTitle>
            <DialogDescription>
              以下のユーザーアカウントを完全に削除します。この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="bg-destructive/10 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">削除対象ユーザー(データベース)</h4>
              <div className="space-y-1 text-sm">
                <p><strong>名前:</strong> {selectedUser.name}</p>
                <p><strong>表示ID:</strong> @{selectedUser.displayID}</p>
                <p><strong>作成日:</strong> {formatDate(selectedUser.createdAt)}</p>
                <p><strong>ログイン回数:</strong> {selectedUser.loginCount}回</p>
                <p><strong>パーティ主催:</strong> {selectedUser.hostedPartyCount}回</p>
                <p><strong>パーティ参加:</strong> {selectedUser.joinedPartyCount}回</p>
              </div>
            </div>
          )}

          {selectedAuthUser && (
            <div className="bg-[hsl(var(--state-warning-bg))] p-4 rounded-lg">
              <h4 className="font-semibold mb-2">削除対象ユーザー(Supabase Auth)</h4>
              <div className="space-y-1 text-sm">
                <p><strong>メール:</strong> {selectedAuthUser.email}</p>
                <p><strong>ユーザーID:</strong> {selectedAuthUser.id}</p>
                <p><strong>作成日:</strong> {formatDate(selectedAuthUser.createdAt)}</p>
                {selectedAuthUser.lastSignInAt && (
                  <p><strong>最終ログイン:</strong> {formatDate(selectedAuthUser.lastSignInAt)}</p>
                )}
                {selectedAuthUser.emailConfirmedAt && (
                  <p><strong>メール確認日:</strong> {formatDate(selectedAuthUser.emailConfirmedAt)}</p>
                )}
                <p><strong>状態:</strong> <span className="text-[hsl(var(--state-warning))] font-medium">登録未完了</span></p>
              </div>
            </div>
          )}

          <div className="bg-[hsl(var(--state-warning-bg))] border border-[hsl(var(--state-warning-border))] p-4 rounded-lg">
<h4 className="font-semibold text-[hsl(var(--state-warning-dark))] mb-2">削除されるデータ</h4>
<ul className="text-sm text-[hsl(var(--state-warning))] space-y-1">
              <li>• Supabase Auth アカウント</li>
              <li>• プロフィール情報</li>
              <li>• パーティ参加履歴</li>
              <li>• メッセージ履歴</li>
              <li>• 通知履歴</li>
              <li>• ストレージファイル</li>
            </ul>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              キャンセル
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? '削除中...' : '削除を実行'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BAN確認ダイアログ */}
      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Ban className="h-5 w-5 text-[hsl(var(--state-warning))]" />
              <span>
                {banAction === 'ban' ? 'BAN' : '解除'}の確認
              </span>
            </DialogTitle>
            <DialogDescription>
              以下のユーザーを{banAction === 'ban' ? 'BAN' : '解除'}します。
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="bg-[hsl(var(--state-warning-bg))] p-4 rounded-lg">
              <h4 className="font-semibold mb-2">対象ユーザー</h4>
              <div className="space-y-1 text-sm">
                <p><strong>名前:</strong> {selectedUser.name}</p>
                <p><strong>表示ID:</strong> @{selectedUser.displayID}</p>
                <p><strong>現在の状態:</strong> {selectedUser.accountStatus}</p>
                <p><strong>新しい状態:</strong> {
                  banAction === 'ban' ? 'banned' : 'active'
                }</p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="banReason" className="text-sm font-medium">
              {banAction === 'ban' ? 'BAN理由（必須）' : '解除理由（必須）'}
            </label>
            <textarea
              id="banReason"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder={banAction === 'ban' ? 'BAN理由を入力してください...' : '解除理由を入力してください...'}
              className="w-full p-3 border rounded-md resize-none"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBanDialogOpen(false)}
              disabled={banning}
            >
              キャンセル
            </Button>
            <Button
              variant={banAction === 'unban' ? 'default' : 'destructive'}
              onClick={confirmBan}
              disabled={banning || !banReason.trim()}
            >
              {banning ? '処理中...' : 
                banAction === 'ban' ? 'BANを実行' : '解除を実行'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
