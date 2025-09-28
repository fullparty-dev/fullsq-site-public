'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { Search, Database, Shield } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { CommonHeader } from '@/components/home/HomeHeader';

interface UserGameId {
  id: string;
  gameId: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminUser {
  id: string;
  displayID: string;
  name: string;
  email: string;
  avatarUrl?: string;
  bannerUrl?: string;
  bio?: string;
  clipUrl?: string;
  devices: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  termsAcceptedAt: string;
  isFirstLoginComplete: boolean;
  inviteCode: string;
  usedInviteCode?: string;
  deletedAt?: string;
  // UserAccount fields
  accountStatus: string;
  role: string;
  loginCount: number;
  lastLoginAt?: string;
  firstLoginAt?: string;
  planType: string;
  premiumStartAt?: string;
  premiumEndAt?: string;
  coinBalance: number;
  accountRestrictionLevel: string;
  specialFlags: string[];
  promoCodeHistory: string[];
  // UserGameProfile fields
  hostedPartyCount: number;
  joinedPartyCount: number;
  reputationScore: number;
  isDiscordLinked: boolean;
  // UserGameId fields
  gameIds: UserGameId[];
}


export default function AdminUserInfoPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<AdminUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'reputationScore' | 'loginCount' | 'coinBalance'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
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
  }, [isInitialized, userData, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // 検索フィルタリングとソート
  useEffect(() => {
    const filtered = users.filter(user =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.displayID.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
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
      } else if (sortBy === 'loginCount') {
        aValue = a.loginCount;
        bValue = b.loginCount;
      } else if (sortBy === 'coinBalance') {
        aValue = a.coinBalance;
        bValue = b.coinBalance;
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

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users/detailed', {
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

  const getStatusBadge = (status: string) => {
    const variants = {
      active: 'default',
      suspended: 'secondary',
      banned: 'destructive',
      unknown: 'outline'
    } as const;

    const labels = {
      active: 'アクティブ',
      suspended: '一時停止',
      banned: '永久停止',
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
          <h1 className="text-3xl font-bold text-foreground mb-2">ユーザー情報閲覧</h1>
          <p className="text-muted-foreground">DBユーザーとUserAccountの詳細情報を確認します</p>
        </div>

        {/* 検索・ソート */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="ユーザー名・ID・メールアドレスで検索..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'createdAt' | 'reputationScore' | 'loginCount' | 'coinBalance')}
              className="px-3 py-2 border border-border rounded-md text-sm bg-background text-foreground"
            >
              <option value="createdAt">作成日時</option>
              <option value="reputationScore">評価スコア</option>
              <option value="loginCount">ログイン回数</option>
              <option value="coinBalance">コイン残高</option>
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

        {/* ユーザー一覧 */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Database className="h-5 w-5 text-foreground" />
            <h2 className="text-xl font-semibold text-foreground">DBユーザー詳細 ({filteredUsers.length}件)</h2>
          </div>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8 text-foreground">読み込み中...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">ユーザーが見つかりません</div>
          ) : (
            filteredUsers.map((user) => (
              <Card key={user.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {/* 基本情報 */}
                    <div className="flex items-center gap-3 mb-4">
                      <h3 className="text-lg font-semibold text-foreground">{user.name}</h3>
                      {getStatusBadge(user.accountStatus)}
                      {getRoleBadge(user.role)}
                    </div>
                    
                    {/* 基本情報 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div className="space-y-2">
                        <h4 className="font-medium text-foreground">基本情報</h4>
                        <div className="space-y-1 text-muted-foreground">
                          <div><span className="font-medium">UID:</span> {user.id}</div>
                          <div><span className="font-medium">ID:</span> {user.displayID}</div>
                          <div><span className="font-medium">メール:</span> {user.email}</div>
                          <div><span className="font-medium">作成日:</span> {new Date(user.createdAt).toLocaleDateString('ja-JP')}</div>
                          <div><span className="font-medium">更新日:</span> {new Date(user.updatedAt).toLocaleDateString('ja-JP')}</div>
                          <div><span className="font-medium">初回ログイン完了:</span> {user.isFirstLoginComplete ? '完了' : '未完了'}</div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-foreground">アカウント情報</h4>
                        <div className="space-y-1 text-muted-foreground">
                          <div><span className="font-medium">ログイン回数:</span> {user.loginCount}</div>
                          <div><span className="font-medium">最終ログイン:</span> {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ja-JP') : 'なし'}</div>
                          <div><span className="font-medium">初回ログイン:</span> {user.firstLoginAt ? new Date(user.firstLoginAt).toLocaleDateString('ja-JP') : 'なし'}</div>
                          <div><span className="font-medium">プラン:</span> {user.planType}</div>
                          <div><span className="font-medium">コイン残高:</span> {user.coinBalance}</div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-foreground">ゲーム統計</h4>
                        <div className="space-y-1 text-muted-foreground">
                          <div><span className="font-medium">評価スコア:</span> {user.reputationScore}</div>
                          <div><span className="font-medium">ホストパーティ:</span> {user.hostedPartyCount}</div>
                          <div><span className="font-medium">参加パーティ:</span> {user.joinedPartyCount}</div>
                          <div><span className="font-medium">制限レベル:</span> {user.accountRestrictionLevel}</div>
                          <div><span className="font-medium">Discord連携:</span> {user.isDiscordLinked ? 'あり' : 'なし'}</div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-foreground">プロフィール情報</h4>
                        <div className="space-y-1 text-muted-foreground">
                          <div><span className="font-medium">招待コード:</span> {user.inviteCode}</div>
                          <div><span className="font-medium">使用招待コード:</span> {user.usedInviteCode || 'なし'}</div>
                          <div><span className="font-medium">自己紹介:</span> {user.bio || 'なし'}</div>
                          <div><span className="font-medium">デバイス:</span> {user.devices.length > 0 ? user.devices.join(', ') : 'なし'}</div>
                          <div><span className="font-medium">特別フラグ:</span> {user.specialFlags && user.specialFlags.length > 0 ? user.specialFlags.join(', ') : 'なし'}</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* URL情報 */}
                    <div className="pt-4 border-t border-border">
                      <h4 className="font-medium text-foreground mb-2">URL情報</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-foreground">アバターURL:</span>
                          <p className="text-muted-foreground mt-1 break-all">{user.avatarUrl || 'なし'}</p>
                        </div>
                        <div>
                          <span className="font-medium text-foreground">バナーURL:</span>
                          <p className="text-muted-foreground mt-1 break-all">{user.bannerUrl || 'なし'}</p>
                        </div>
                        <div>
                          <span className="font-medium text-foreground">クリップURL:</span>
                          <p className="text-muted-foreground mt-1 break-all">{user.clipUrl || 'なし'}</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* ゲーム情報 */}
                    <div className="pt-4 border-t border-border">
                      <h4 className="font-medium text-foreground mb-2">ゲーム情報</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-foreground">所有ゲーム:</span>
                        </div>
                        <div>
                          <span className="font-medium text-foreground">所有VCツール:</span>
                        </div>
                      </div>
                      
                      {/* UserGameId情報 */}
                      {user.gameIds.length > 0 && (
                        <div className="mt-4">
                          <span className="font-medium text-foreground">ゲームID:</span>
                          <div className="mt-2 space-y-2">
                            {user.gameIds.map((gameId) => (
                              <div key={gameId.id} className="bg-card-inner p-3 rounded-lg">
                                <div className="text-muted-foreground">
                                  <span className="font-medium">ゲームID:</span> {gameId.gameId} | 
                                  <span className="font-medium ml-2">値:</span> {gameId.value} | 
                                  <span className="font-medium ml-2">作成日:</span> {new Date(gameId.createdAt).toLocaleDateString('ja-JP')}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* 履歴情報 */}
                    {user.promoCodeHistory.length > 0 && (
                      <div className="pt-4 border-t border-border">
                        <h4 className="font-medium text-foreground mb-2">履歴情報</h4>
                        <div>
                          <span className="font-medium text-foreground">プロモコード履歴:</span>
                          <p className="text-muted-foreground mt-1">{user.promoCodeHistory.join(', ')}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
