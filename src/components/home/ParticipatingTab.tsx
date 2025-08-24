'use client';

import { useState } from 'react';
import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { usePartyPolling } from '@/hooks/usePartyPolling';
import { getAuthToken } from '@/lib/auth';
import PartyList from '@/components/search/PartyList';
import PartyStatusManager from '@/components/party/PartyStatusManager';
import { useToast } from '@/components/ui/toast';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Party } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isInitialized, isLoggingOut } = useAuth();
  const toast = useToast();
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);

  // リアルタイム接続（フォールバック用）

  // ポーリングを使用してパーティ情報を監視
  const { parties, loading, error, refetch } = usePartyPolling({
    intervalMs: 2000, // 2秒間隔で監視
    onPartyUpdated: (updatedParties) => {
      console.log('📊 ParticipatingTab: ポーリングでパーティが更新されました', { count: updatedParties.length });
    }
  });

  // リアルタイム更新の設定（ログのみ、実際の更新はポーリングに任せる）
  useRealtime({
    onPartyCreated: (newParty) => {
      console.log('🔄 ParticipatingTab: 新しいパーティが作成されました', newParty.id);
      // ポーリングが更新を検出するまで待つ
      refetch();
    },
    
    onPartyUpdated: (updatedParty) => {
      console.log('🔄 ParticipatingTab: パーティが更新されました', updatedParty.id);
      refetch();
    },
    
    onPartyDeleted: (deletedPartyId) => {
      console.log('🔄 ParticipatingTab: パーティが削除されました', deletedPartyId);
      refetch();
    },
    
    onMemberJoined: (partyId, member) => {
      console.log('🔄 ParticipatingTab: メンバーが参加しました', { partyId, memberId: member.userId });
      if (member.userId === user?.id) {
        toast.success('パーティに参加しました！');
      }
      refetch();
    },
    
    onMemberLeft: (partyId, memberId) => {
      console.log('🔄 ParticipatingTab: メンバーが退出しました', { partyId, memberId });
      if (memberId === user?.id) {
        toast.info('パーティから退出しました');
      }
      refetch();
    }
  });

  // パーティ退出確認ハンドラー
  const handleLeavePartyClick = (party: Party, skipConfirmation = false) => {
    setSelectedParty(party);
    
    // マッチング後の評価完了時は確認をスキップ
    if (skipConfirmation) {
      handleLeavePartyConfirm();
    } else {
      setIsLeaveConfirmDialogOpen(true);
    }
  };

  // 評価完了後の退出処理（PartyIdExchangeCardから呼び出される）
  const handleEvaluationComplete = async (party: Party) => {
    setSelectedParty(party);
    
    try {
      const response = await fetch(`/api/party/${party.id}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティからの退出に失敗しました');
      }

      // 成功時の処理
      const isMatched = party.status === 'matched';
      toast.success(isMatched ? 'マッチを終了しました' : 'パーティから退出しました');

      // 退出後は手動でパーティ一覧を再取得
      await refetch();

    } catch (error) {
      console.error('評価完了後の退出エラー:', error);
      toast.error('パーティからの退出に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setSelectedParty(null);
    }
  };

  // パーティ退出実行ハンドラー
  const handleLeavePartyConfirm = async () => {
    if (!user?.id || !selectedParty) return;

    try {
      const response = await fetch(`/api/party/${selectedParty.id}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティからの退出に失敗しました');
      }

      // 成功時の処理 - マッチング状態を考慮
      const isHost = selectedParty.hostId === user.id;
      const isMatched = selectedParty.status === 'matched';
      
      if (isMatched) {
        // マッチング後: 誰でも個人として終了
        toast.success('マッチを終了しました');
      } else {
        // マッチング前: ホスト解散 vs メンバー退出
        toast.success(isHost ? 'パーティを解散しました' : 'パーティから退出しました');
      }

      // 退出後は手動でパーティ一覧を再取得
      await refetch();

    } catch (error) {
      console.error('パーティ退出エラー:', error);
      toast.error('パーティからの退出に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setIsLeaveConfirmDialogOpen(false);
      setSelectedParty(null);
    }
  };

  // 認証状態の確認を最小限に（サーチページと同様）
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>認証状態を確認中...</span>
        </div>
      </div>
    );
  }

  // ログアウト処理中の場合は専用の表示
  if (isLoggingOut) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>ログアウト中...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>参加中のパーティを読み込み中...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <AlertCircle className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">エラーが発生しました</h2>
        <p className="mb-8 max-w-md mx-auto">
          参加中パーティの読み込みに失敗しました
        </p>
        <p className="text-sm">
          しばらく時間をおいてから再度お試しください
        </p>
      </div>
    );
  }

  if (parties.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">参加中のパーティ</h2>
        <p className="mb-8 max-w-md mx-auto">
          {!user ? 'ログインして参加中のパーティを確認しましょう' : '現在参加中のパーティはありません'}
        </p>
        <p className="text-sm">
          {!user ? '' : 'パーティを探して参加してみましょう'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex justify-center pb-1">
      <div className="w-full max-w-2xl px-2">

        {/* パーティ状態管理コンポーネントを最初に表示 */}
        {parties.map((party) => (
          <PartyStatusManager
            key={`status-${party.id}`}
            party={party}
            currentUserId={user?.id || ''}
            onLeaveParty={(skipConfirmation) => {
              if (skipConfirmation) {
                handleEvaluationComplete(party);
              } else {
                handleLeavePartyClick(party, false);
              }
            }}
          />
        ))}

        {/* 既存のパーティカード（参考・詳細情報用） */}
        <div className="flex justify-center">
          <PartyList
            parties={parties}
            users={[]}
            currentUserId={user?.id}
            onLeave={(partyId) => {
              const party = parties.find(p => p.id === partyId);
              if (party) handleLeavePartyClick(party, false);
            }}
            className="space-y-2 w-full max-w-md"
            gameId="apex"
          />
        </div>
      </div>

      {/* 退出確認モーダル */}
      <Dialog open={isLeaveConfirmDialogOpen} onOpenChange={setIsLeaveConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            {selectedParty?.status === 'matched' 
              ? 'マッチを終了しますか？'
              : 'このパーティから退出しますか？'
            }
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            {selectedParty?.status === 'matched' 
              ? 'マッチを終了すると、このパーティでのプレイが完了します。'
              : selectedParty?.hostId === user?.id 
                ? 'ホストとして退出すると、パーティが解散されます。'
                : '退出すると、このパーティに参加できなくなります。'
            }
          </DialogDescription>
          

          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLeavePartyConfirm}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/80"
            >
              {selectedParty?.status === 'matched' 
                ? '終了する'
                : selectedParty?.hostId === user?.id 
                  ? '解散する' 
                  : '退出する'
              }
            </Button>
            <Button 
              onClick={() => {
                setIsLeaveConfirmDialogOpen(false);
                setSelectedParty(null);
              }}
              variant="outline"
              className="w-full"
            >
              キャンセル
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
