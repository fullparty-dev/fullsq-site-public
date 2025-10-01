'use client';

import { Search, Trash2, Users, AlertTriangle, Gamepad2, Calendar, MessageSquare, Trophy, User, Wrench, Shield, Filter } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface PartyMember {
  id: string;
  userId: string;
  joinedAt: string;
  leftAt?: string;
  roles: string[];
  user: {
    id: string;
    displayID: string;
    name: string;
    avatarUrl?: string;
  };
}

interface Party {
  id: string;
  gameTitle: string;
  type: string;
  startAt: string;
  maxMembers: number;
  status: string;
  createdAt: string;
  endedAt?: string;
  hasBeenEstablished: boolean;
  host: {
    id: string;
    displayID: string;
    name: string;
    avatarUrl?: string;
  };
  members: PartyMember[];
  _count: {
    members: number;
    chatMessages: number;
    matchHistory: number;
  };
}

interface Pagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

export default function AdminPartiesPage() {
  const [parties, setParties] = useState<Party[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    totalCount: 0,
    totalPages: 0
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [cleaningParties, setCleaningParties] = useState(false);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  const fetchParties = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const params = new URLSearchParams({
        search: searchTerm,
        status: statusFilter,
        page: pagination.page.toString(),
        limit: pagination.limit.toString()
      });

      const response = await fetch(`/api/admin/parties?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setParties(data.parties);
        setPagination(data.pagination);
      } else {
        toast.error('エラー', 'パーティ一覧の取得に失敗しました');
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('エラー', 'パーティ一覧の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [toast, searchTerm, statusFilter, pagination.page, pagination.limit]);

  // パーティ一覧取得
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    // 管理者権限チェック
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    
    fetchParties();
  }, [isInitialized, userData, isAuthenticated, searchTerm, statusFilter, pagination.page, pagination.limit]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDeleteParty = (party: Party) => {
    setSelectedParty(party);
    setDeleteReason('');
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedParty) return;

    try {
      setDeleting(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch(`/api/admin/parties/${selectedParty.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: deleteReason || '管理者による強制削除'
        }),
      });

      if (response.ok) {
        toast.success('削除完了', `${selectedParty.gameTitle}のパーティを削除しました`);
        fetchParties();
        setDeleteDialogOpen(false);
        setSelectedParty(null);
        setDeleteReason('');
      } else {
        const error = await response.json();
        toast.error('削除失敗', error.error || 'パーティの削除に失敗しました');
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('削除失敗', 'パーティの削除に失敗しました');
    } finally {
      setDeleting(false);
    }
  };

  const getAuthToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const handleCleanupParties = async () => {
    const token = await getAuthToken();
    if (!token) return;

    if (!confirm('メンテナンスにより全パーティを解散します。よろしいですか？')) {
      return;
    }

    setCleaningParties(true);
    try {
      const response = await fetch('/api/admin/maintenance/parties', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        toast.success('成功', `パーティクリーンアップ完了: ${data.data.deletedParties}件のパーティを解散しました`);
        // パーティ一覧を再取得
        await fetchParties();
      } else {
        throw new Error(data.error || 'パーティクリーンアップに失敗しました');
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('エラー', 'パーティクリーンアップに失敗しました');
    } finally {
      setCleaningParties(false);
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

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'open':
        return 'default';
      case 'cancelled':
        return 'destructive';
      case 'ended':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-[hsl(var(--state-success-bg))] text-[hsl(var(--state-success-dark))] border-[hsl(var(--state-success-border))]';
      case 'cancelled':
        return 'bg-[hsl(var(--state-error-bg))] text-[hsl(var(--state-error-dark))] border-[hsl(var(--state-error-border))]';
      case 'ended':
        return 'bg-[hsl(var(--system-gray-100))] text-[hsl(var(--system-gray-800))] border-[hsl(var(--system-gray-200))]';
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
          <h1 className="text-3xl font-bold mb-2 text-foreground">パーティ管理</h1>
          <p className="text-muted-foreground">パーティの検索と削除を行います</p>
        </div>

        {/* パーティクリーンアップ */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-2">パーティクリーンアップ</h3>
                <p className="text-sm text-muted-foreground">
                  メンテナンス発動時に、アクティブな全パーティを論理削除（解散）します。
                  パーティメンバーも自動的に退出処理されます。
                </p>
              </div>
              <Button 
                onClick={handleCleanupParties} 
                disabled={cleaningParties}
                variant="destructive"
                className="ml-4"
              >
                <Wrench className="h-4 w-4 mr-2" />
                {cleaningParties ? '処理中...' : 'パーティクリーンアップ実行'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 検索バーとフィルター */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="ユーザーのサービスID（表示ID）で検索..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">ステータス:</span>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="ステータスを選択" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">すべて</SelectItem>
                <SelectItem value="open">open</SelectItem>
                <SelectItem value="ended">ended</SelectItem>
                <SelectItem value="cancelled">cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* パーティ一覧 */}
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
              {parties.map((party) => (
                <Card key={party.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="font-semibold text-lg">{party.gameTitle}</h3>
                          <Badge 
                            variant={getStatusBadgeVariant(party.status)}
                            className={getStatusBadgeColor(party.status)}
                          >
                            {party.status}
                          </Badge>
                          {party.hasBeenEstablished && (
                            <Badge variant="outline" className="bg-[hsl(var(--state-info-bg))] text-[hsl(var(--state-info-dark))] border-[hsl(var(--state-info-border))]">
                              成立済み
                            </Badge>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2 text-sm">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">ホスト:</span>
                              <span className="font-medium">@{party.host.displayID}</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">開始:</span>
                              <span>{formatDate(party.startAt)}</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">メンバー:</span>
                              <span>{party._count.members}/{party.maxMembers}人</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center space-x-2 text-sm">
                              <MessageSquare className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">チャット:</span>
                              <span>{party._count.chatMessages}件</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm">
                              <Trophy className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">マッチ履歴:</span>
                              <span>{party._count.matchHistory}件</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm">
                              <Gamepad2 className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">作成:</span>
                              <span>{formatDate(party.createdAt)}</span>
                            </div>
                          </div>
                        </div>

                        {/* メンバー一覧 */}
                        {party.members.length > 0 && (
                          <div className="mb-4">
                            {/* アクティブメンバー（openパーティのみ） */}
                            {party.status === 'open' && party.members.filter(m => !m.leftAt).length > 0 && (
                              <div className="mb-3">
                                <h4 className="text-sm font-medium text-muted-foreground mb-2">アクティブメンバー</h4>
                                <div className="flex flex-wrap gap-2">
                                  {party.members
                                    .filter(member => !member.leftAt)
                                    .map((member) => (
                                      <Badge key={member.id} variant="outline" className="text-xs">
                                        @{member.user.displayID} (ID: {member.user.id})
                                      </Badge>
                                    ))}
                                </div>
                              </div>
                            )}

                            {/* 参加者履歴（全メンバー） */}
                            <div>
                              <h4 className="text-sm font-medium text-muted-foreground mb-2">
                                {party.status === 'open' ? '参加者履歴' : '参加者一覧'}
                              </h4>
                              <div className="space-y-1">
                                {party.members
                                  .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime())
                                  .map((member) => (
                                    <div key={member.id} className="flex items-center justify-between text-xs bg-muted/50 p-2 rounded">
                                      <div className="flex items-center space-x-2">
                                        <span className="font-medium">@{member.user.displayID}</span>
                                        <span className="text-muted-foreground">(ID: {member.user.id})</span>
                                      </div>
                                      <div className="flex items-center space-x-2 text-muted-foreground">
                                        <span>参加: {formatDate(member.joinedAt)}</span>
                                        {member.leftAt && (
                                          <span>退出: {formatDate(member.leftAt)}</span>
                                        )}
                                        {!member.leftAt && party.status === 'open' && (
                                          <Badge variant="outline" className="text-xs">アクティブ</Badge>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteParty(party)}
                        className="flex items-center space-x-1 ml-4"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>削除</span>
                      </Button>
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
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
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
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                >
                  次へ
                </Button>
              </div>
            )}

            {parties.length === 0 && !loading && (
              <div className="text-center py-12 text-muted-foreground">
                <Gamepad2 className="h-16 w-16 mx-auto mb-6 opacity-50" />
                <h2 className="text-xl font-semibold mb-4">パーティが見つかりません</h2>
                <p className="mb-8 max-w-md mx-auto">
                  {searchTerm ? '検索条件に一致するパーティがありません' : 'パーティが存在しません'}
                </p>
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
                <span>パーティ削除の確認</span>
              </DialogTitle>
              <DialogDescription>
                以下のパーティを完全に削除します。この操作は取り消せません。
              </DialogDescription>
            </DialogHeader>
            
            {selectedParty && (
              <div className="bg-destructive/10 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">削除対象パーティ</h4>
                <div className="space-y-1 text-sm">
                  <p><strong>ゲーム:</strong> {selectedParty.gameTitle}</p>
                  <p><strong>ホスト:</strong> @{selectedParty.host.displayID}</p>
                  <p><strong>ステータス:</strong> {selectedParty.status}</p>
                  <p><strong>メンバー数:</strong> {selectedParty._count.members}人</p>
                  <p><strong>チャットメッセージ:</strong> {selectedParty._count.chatMessages}件</p>
                  <p><strong>マッチ履歴:</strong> {selectedParty._count.matchHistory}件</p>
                  <p><strong>作成日:</strong> {formatDate(selectedParty.createdAt)}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="delete-reason" className="text-sm font-medium">
                削除理由（任意）
              </label>
              <Textarea
                id="delete-reason"
                placeholder="削除理由を入力してください..."
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                rows={3}
              />
            </div>

            <div className="bg-[hsl(var(--state-warning-bg))] border border-[hsl(var(--state-warning-border))] p-4 rounded-lg">
              <h4 className="font-semibold text-[hsl(var(--state-warning-dark))] mb-2">削除されるデータ</h4>
              <ul className="text-sm text-[hsl(var(--state-warning))] space-y-1">
                <li>• パーティ情報</li>
                <li>• パーティメンバー情報</li>
                <li>• チャットメッセージ</li>
                <li>• マッチ履歴</li>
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
      </div>
    </div>
  );
}
