'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { Search, Trash2, User, Shield, Database, Users, CheckCircle, Ban, Unlock, AlertTriangle, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { CommonHeader } from '@/components/home/HomeHeader';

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
  specialFlags: string[];
}

interface AuthUser {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt?: string;
  emailConfirmedAt?: string;
  isIncomplete: boolean;
}

export default function AdminUserActionsPage() {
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
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [banning, setBanning] = useState(false);
  const [banAction, setBanAction] = useState<'ban' | 'unban'>('ban');
  const [banReason, setBanReason] = useState('');
  const [specialFlagsDialogOpen, setSpecialFlagsDialogOpen] = useState(false);
  const [updatingSpecialFlags, setUpdatingSpecialFlags] = useState(false);
  const [developerFlag, setDeveloperFlag] = useState(false);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  // ユーザー一覧取得
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    // 管理者権限チェック
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    
    fetchUsers();
    fetchAuthUsers();
  }, [isInitialized, userData, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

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
  }, [users, searchTerm, sortBy, sortOrder]);

  // Authユーザーの検索フィルタリング
  useEffect(() => {
    const filtered = authUsers.filter(user =>
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const sorted = [...filtered].sort((a, b) => {
      const aValue = new Date(a.createdAt).getTime();
      const bValue = new Date(b.createdAt).getTime();
      
      if (sortOrder === 'asc') {
        return aValue - bValue;
      } else {
        return bValue - aValue;
      }
    });

    setFilteredAuthUsers(sorted);
  }, [authUsers, searchTerm, sortOrder]);

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('ユーザー一覧の取得に失敗しました');
      }

      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error('ユーザー一覧取得エラー:', error);
      toast.error('エラー', 'ユーザー一覧の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuthUsers = async () => {
    try {
      const response = await fetch('/api/admin/auth-users', {
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Authユーザー一覧の取得に失敗しました');
      }

      const data = await response.json();
      setAuthUsers(data.users || []);
    } catch (error) {
      console.error('Authユーザー一覧取得エラー:', error);
      toast.error('エラー', 'Authユーザー一覧の取得に失敗しました');
    }
  };

  const handleDeleteUser = async (user: AdminUser) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteAuthUser = async (user: AuthUser) => {
    setSelectedAuthUser(user);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedUser && !selectedAuthUser) return;

    setDeleting(true);
    try {
      const endpoint = selectedUser 
        ? `/api/admin/users/${selectedUser.id}`
        : `/api/admin/auth-users/${selectedAuthUser!.id}`;
      
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('削除に失敗しました');
      }

      toast.success('削除完了', selectedUser 
        ? `ユーザー ${selectedUser.displayID} を削除しました`
        : `Authユーザー ${selectedAuthUser!.email} を削除しました`);

      // リストを更新
      if (selectedUser) {
        setUsers(users.filter(u => u.id !== selectedUser.id));
      } else {
        setAuthUsers(authUsers.filter(u => u.id !== selectedAuthUser!.id));
      }

      setDeleteDialogOpen(false);
      setSelectedUser(null);
      setSelectedAuthUser(null);
    } catch (error) {
      console.error('削除エラー:', error);
      toast.error('エラー', '削除に失敗しました');
    } finally {
      setDeleting(false);
    }
  };

  const handleCompleteVerification = async (user: AuthUser) => {
    setSelectedAuthUser(user);
    setCompletingVerification(true);
    
    try {
      const response = await fetch(`/api/admin/auth-users/${user.id}/complete-verification`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('認証完了に失敗しました');
      }

      toast.success('認証完了', `ユーザー ${user.email} の認証を完了しました`);

      // リストを更新
      setAuthUsers(authUsers.map(u => 
        u.id === user.id 
          ? { ...u, emailConfirmedAt: new Date().toISOString(), isIncomplete: false }
          : u
      ));
    } catch (error) {
      console.error('認証完了エラー:', error);
      toast.error('エラー', '認証完了に失敗しました');
    } finally {
      setCompletingVerification(false);
      setSelectedAuthUser(null);
    }
  };

  const openBanDialog = (user: AdminUser, action: 'ban' | 'unban') => {
    setSelectedUser(user);
    setBanAction(action);
    setBanReason('');
    setBanDialogOpen(true);
  };

  const confirmBan = async () => {
    if (!selectedUser || !banReason.trim()) return;

    setBanning(true);
    try {
      const response = await fetch(`/api/admin/users/${selectedUser.id}/ban`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          action: banAction,
          reason: banReason
        })
      });

      if (!response.ok) {
        throw new Error('BAN操作に失敗しました');
      }

      const actionText = banAction === 'ban' ? 'BAN' : '解除';
      
      toast.success('BAN操作完了', `ユーザー ${selectedUser.displayID} を${actionText}しました`);

      // リストを更新
      setUsers(users.map(u => 
        u.id === selectedUser.id 
          ? { ...u, accountStatus: banAction === 'unban' ? 'active' : banAction }
          : u
      ));

      setBanDialogOpen(false);
      setSelectedUser(null);
      setBanReason('');
    } catch (error) {
      console.error('BAN操作エラー:', error);
      toast.error('エラー', 'BAN操作に失敗しました');
    } finally {
      setBanning(false);
    }
  };

  const openSpecialFlagsDialog = (user: AdminUser) => {
    setSelectedUser(user);
    setDeveloperFlag(user.specialFlags?.includes('developer') ?? false);
    setSpecialFlagsDialogOpen(true);
  };

  const confirmSpecialFlagsUpdate = async () => {
    if (!selectedUser) return;

    setUpdatingSpecialFlags(true);
    try {
      const newSpecialFlags = developerFlag ? ['developer'] : [];
      
      const response = await fetch(`/api/admin/users/${selectedUser.id}/special-flags`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          specialFlags: newSpecialFlags
        })
      });

      if (!response.ok) {
        throw new Error('specialFlags更新に失敗しました');
      }

      toast.success('更新完了', `ユーザー ${selectedUser.displayID} のspecialFlagsを更新しました`);

      // リストを更新
      setUsers(users.map(u => 
        u.id === selectedUser.id 
          ? { ...u, specialFlags: newSpecialFlags }
          : u
      ));

      setSpecialFlagsDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('specialFlags更新エラー:', error);
      toast.error('エラー', 'specialFlags更新に失敗しました');
    } finally {
      setUpdatingSpecialFlags(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      active: 'default',
      banned: 'destructive',
      unknown: 'outline'
    } as const;

    const labels = {
      active: 'アクティブ',
      banned: 'BAN',
      unknown: '不明'
    };

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'outline'}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  const getRoleBadge = (role: string) => {
    const variants = {
      admin: 'destructive',
      user: 'default'
    } as const;

    const labels = {
      admin: '管理者',
      user: '一般ユーザー'
    };

    return (
      <Badge variant={variants[role as keyof typeof variants] || 'default'}>
        {labels[role as keyof typeof labels] || role}
      </Badge>
    );
  };

  if (!isInitialized || (isAuthenticated && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold mb-2 text-foreground">
            {!isInitialized ? '認証中...' : 'ユーザー情報取得中...'}
          </h2>
          <p className="text-muted-foreground">
            {!isInitialized ? '認証状態を確認しています' : 'ユーザー情報を読み込んでいます'}
          </p>
        </div>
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
      
      <div className="pt-16 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">ユーザー操作管理</h1>
          <p className="text-muted-foreground">ユーザーのBAN・削除・承認操作を行います</p>
        </div>

        {/* 検索・ソート */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="ユーザー名またはIDで検索..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'createdAt' | 'reputationScore')}
              className="px-3 py-2 border border-border rounded-md text-sm bg-background text-foreground"
            >
              <option value="createdAt">作成日時</option>
              <option value="reputationScore">評価スコア</option>
            </select>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </Button>
          </div>
        </div>

        {/* タブ */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'database' | 'auth')} className="mb-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="database" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              DBユーザー ({filteredUsers.length})
            </TabsTrigger>
            <TabsTrigger value="auth" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Authユーザー ({filteredAuthUsers.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* DBユーザー一覧 */}
        {activeTab === 'database' && (
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8 text-foreground">読み込み中...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ユーザーが見つかりません</div>
            ) : (
              filteredUsers.map((user) => (
                <Card key={user.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-foreground">{user.name}</h3>
                          {getStatusBadge(user.accountStatus)}
                          {getRoleBadge(user.role)}
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground mb-3">
                          <div>
                            <span className="font-medium">ID:</span> {user.displayID}
                          </div>
                          <div>
                            <span className="font-medium">作成日:</span> {new Date(user.createdAt).toLocaleDateString('ja-JP')}
                          </div>
                          <div>
                            <span className="font-medium">ログイン回数:</span> {user.loginCount}
                          </div>
                          <div>
                            <span className="font-medium">評価スコア:</span> {user.reputationScore}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                          <div>
                            <span className="font-medium">ホストパーティ:</span> {user.hostedPartyCount}
                          </div>
                          <div>
                            <span className="font-medium">参加パーティ:</span> {user.joinedPartyCount}
                          </div>
                          <div>
                            <span className="font-medium">最終ログイン:</span> {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ja-JP') : 'なし'}
                          </div>
                        </div>
                        
                        {/* specialFlags表示 */}
                        {user.specialFlags && user.specialFlags.length > 0 && (
                          <div className="mt-2">
                            <span className="font-medium text-sm text-muted-foreground">特別フラグ:</span>
                            <div className="flex gap-1 mt-1">
                              {user.specialFlags.map((flag) => (
                                <Badge key={flag} variant="secondary" className="text-xs">
                                  {flag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex flex-col gap-2 ml-4">
                        {/* BAN操作ボタン */}
                        {user.accountStatus === 'active' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openBanDialog(user, 'ban')}
                            className="text-[hsl(var(--state-error))] border-[hsl(var(--state-error-border))] hover:bg-[hsl(var(--state-error-bg))]"
                          >
                            <Ban className="h-4 w-4 mr-1" />
                            BAN
                          </Button>
                        )}
                        
                        {user.accountStatus === 'banned' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openBanDialog(user, 'unban')}
                            className="text-[hsl(var(--state-success))] border-[hsl(var(--state-success-border))] hover:bg-[hsl(var(--state-success-bg))]"
                          >
                            <Unlock className="h-4 w-4 mr-1" />
                            解除
                          </Button>
                        )}
                        
                        {/* specialFlags編集ボタン */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openSpecialFlagsDialog(user)}
                          className="text-[hsl(var(--state-info))] border-[hsl(var(--state-info-border))] hover:bg-[hsl(var(--state-info-bg))]"
                        >
                          <Settings className="h-4 w-4 mr-1" />
                          フラグ編集
                        </Button>
                        
                        {/* 削除ボタン */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteUser(user)}
                          className="text-[hsl(var(--state-error))] border-[hsl(var(--state-error-border))] hover:bg-[hsl(var(--state-error-bg))]"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          削除
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Authユーザー一覧 */}
        {activeTab === 'auth' && (
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8 text-foreground">読み込み中...</div>
            ) : filteredAuthUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">Authユーザーが見つかりません</div>
            ) : (
              filteredAuthUsers.map((user) => (
                <Card key={user.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-foreground">{user.email}</h3>
                          {user.isIncomplete && (
                            <Badge variant="secondary">未完了</Badge>
                          )}
                          {user.emailConfirmedAt && (
                            <Badge variant="default">認証済み</Badge>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                          <div>
                            <span className="font-medium">ID:</span> {user.id}
                          </div>
                          <div>
                            <span className="font-medium">作成日:</span> {new Date(user.createdAt).toLocaleDateString('ja-JP')}
                          </div>
                          <div>
                            <span className="font-medium">最終サインイン:</span> {user.lastSignInAt ? new Date(user.lastSignInAt).toLocaleDateString('ja-JP') : 'なし'}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2 ml-4">
                        {/* 認証完了ボタン */}
                        {user.isIncomplete && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCompleteVerification(user)}
                            disabled={completingVerification}
                            className="text-[hsl(var(--state-info))] border-[hsl(var(--state-info-border))] hover:bg-[hsl(var(--state-info-bg))]"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            {completingVerification ? '処理中...' : '認証完了'}
                          </Button>
                        )}
                        
                        {/* 削除ボタン */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAuthUser(user)}
                          className="text-[hsl(var(--state-error))] border-[hsl(var(--state-error-border))] hover:bg-[hsl(var(--state-error-bg))]"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          削除
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* 削除確認ダイアログ */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[hsl(var(--state-error))]" />
                削除確認
              </DialogTitle>
              <DialogDescription>
                {selectedUser 
                  ? `ユーザー「${selectedUser.displayID}」を削除しますか？この操作は取り消せません。`
                  : `Authユーザー「${selectedAuthUser?.email}」を削除しますか？この操作は取り消せません。`
                }
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                キャンセル
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? '削除中...' : '削除'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* BAN確認ダイアログ */}
        <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Ban className="h-5 w-5 text-[hsl(var(--state-warning))]" />
                BAN操作確認
              </DialogTitle>
              <DialogDescription>
                ユーザー「{selectedUser?.displayID}」を
                {banAction === 'ban' ? 'BAN' : '解除'}しますか？
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {banAction === 'ban' ? 'BAN理由（必須）' : '解除理由（必須）'}
                </label>
                <Input
                  placeholder={banAction === 'ban' ? 'BAN理由を入力してください' : '解除理由を入力してください'}
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                />
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setBanDialogOpen(false)}>
                キャンセル
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmBan}
                disabled={banning || !banReason.trim()}
              >
                {banning ? '処理中...' : '実行'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* specialFlags編集ダイアログ */}
        <Dialog open={specialFlagsDialogOpen} onOpenChange={setSpecialFlagsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-[hsl(var(--state-info))]" />
                特別フラグ編集
              </DialogTitle>
              <DialogDescription>
                ユーザー「{selectedUser?.displayID}」の特別フラグを編集します
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="developer-flag" className="text-sm font-medium">
                  Developer フラグ
                </Label>
                <Switch
                  id="developer-flag"
                  checked={developerFlag}
                  onCheckedChange={setDeveloperFlag}
                />
              </div>
              <div className="text-xs text-muted-foreground">
                Developer フラグが有効なユーザーは、メンテナンス中でもアクセス可能です
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setSpecialFlagsDialogOpen(false)}>
                キャンセル
              </Button>
              <Button 
                onClick={confirmSpecialFlagsUpdate}
                disabled={updatingSpecialFlags}
              >
                {updatingSpecialFlags ? '更新中...' : '更新'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
