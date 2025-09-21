'use client';

import { useState, useRef } from 'react';
import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { usePartyPolling } from '@/hooks/usePartyPolling';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { usePartyLeave } from '@/hooks/usePartyLeave';
import PartyStatusManager from '@/components/party/PartyStatusManager';
import PartyEvaluationModal from '@/components/party/PartyEvaluationModal';
import { useToast } from '@/components/ui/toast';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ProtectedAuthGuard } from '@/components/ui/auth-guard';
import type { Party, PartyMember } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isLoggingOut } = useAuth();
  const toast = useToast();
  const { refetch: refetchPartyStatus } = usePartyStatus();
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);

  // 統一された退出処理
  const { leaveParty, isLeaving } = usePartyLeave({
    onSuccess: async () => {
      await refetch();
      await refetchPartyStatus();
    },
    onError: (error) => {
      console.error('退出エラー:', error);
    },
    onRequiresEvaluation: (party, partyMembers) => {
      setSelectedParty({
        ...party,
        members: (partyMembers as PartyMember[]) || party.members
      });
      setIsEvaluationModalOpen(true);
      setIsLeaveConfirmDialogOpen(false);
    },
    onStateSync: async () => {
      // 状態の不整合を防ぐため、パーティ情報を再取得
      await refetch();
      await refetchPartyStatus();
    }
  });
  const evaluationModalRef = useRef(false);

  // 認証済みの場合のみポーリングを使用してパーティ情報を監視
  const { parties, loading, error, refetch } = usePartyPolling({
    intervalMs: 2000 // 2秒間隔で監視
  });

  // 認証済みの場合のみリアルタイム更新の設定（実際の更新はポーリングに任せる）
  useRealtime({
    onPartyCreated: () => refetch(),
    onPartyUpdated: () => refetch(),
    onPartyDeleted: () => refetch(),
    onMemberJoined: (partyId, member) => {
      if (member.userId === user?.id) {
        toast.success('パーティに参加しました！');
      }
      refetch();
    },
    onMemberLeft: (partyId, memberId) => {
      // 手動退出処理中はリアルタイム更新のメッセージを抑制
      if (memberId === user?.id && !isEvaluating) {
        toast.success('パーティから退出しました');
      }
      refetch();
    }
  });

  // パーティ退出確認ハンドラー
  const handleLeavePartyClick = (party: Party, skipConfirmation = false) => {
    setSelectedParty(party);
    
    // プレイ終了ボタンから呼ばれた場合（成立済みパーティ）
    if (skipConfirmation) {
      // 統一された退出処理を使用
      leaveParty(party, true);
    } else {
      // 退出ボタンから呼ばれた場合は確認ダイアログを表示
      setIsLeaveConfirmDialogOpen(true);
    }
  };

  // 評価完了後の処理
  const handleEvaluationComplete = async () => {
    if (!selectedParty) return;
    
    try {
      // 評価完了APIで評価と退出が同時に処理されるため、追加の処理は不要
      // 成功時の処理
      await refetch();
      // パーティ状況を更新
      await refetchPartyStatus();

    } catch (error) {
      console.error('評価完了エラー:', error);
      toast.error('評価の完了に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setIsEvaluationModalOpen(false);
      evaluationModalRef.current = false;
      setSelectedParty(null);
      setIsEvaluating(false);
    }
  };



  const fallback = (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">ログインが必要です</h3>
        <p className="text-muted-foreground mb-4">
          参加中のパーティを確認するにはアカウントが必要です。
        </p>
        <Button asChild>
          <a href="/auth/login">ログイン</a>
        </Button>
      </div>
    </div>
  );

  // 未ログインの場合は専用の表示
  if (!user) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">参加中のパーティ</h2>
        <p className="mb-8 max-w-md mx-auto">
          ログインして参加中のパーティを確認しましょう
        </p>
        <p className="text-sm">
          パーティに参加するにはログインが必要です
        </p>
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
          現在参加中のパーティはありません
        </p>
        <p className="text-sm">
          パーティを探して参加してみましょう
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
              handleLeavePartyClick(party, skipConfirmation);
            }}
            isEvaluating={isLeaving}
          />
        ))}


      </div>

      {/* 評価モーダル */}
      {selectedParty && (
        <PartyEvaluationModal
          isOpen={isEvaluationModalOpen}
          onClose={() => {
            setIsEvaluationModalOpen(false);
            evaluationModalRef.current = false;
            setSelectedParty(null);
          }}
          party={selectedParty}
          currentUserId={user?.id || ''}
          onComplete={handleEvaluationComplete}
        />
      )}

      {/* 退出確認モーダル */}
      <Dialog open={isLeaveConfirmDialogOpen} onOpenChange={setIsLeaveConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            {selectedParty && selectedParty.hasBeenEstablished
              ? 'パーティを終了しますか？'
              : 'このパーティから退出しますか？'
            }
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            {selectedParty && selectedParty.hasBeenEstablished
              ? 'パーティから退出すると、一緒にプレイしたメンバーを評価できます。'
              : '退出すると、このパーティに参加できなくなります。'
            }
          </DialogDescription>
          

          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => selectedParty && leaveParty(selectedParty)}
              disabled={isLeaving}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/80"
            >
              {isLeaving ? '処理中...' : '退出する'}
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
