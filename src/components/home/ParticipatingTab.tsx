'use client';

import { useState, useRef, useCallback } from 'react';
import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimeParties } from '@/hooks/useRealtimeParties';
import { usePartyLeave } from '@/hooks/usePartyLeave';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import PartyStatusManager from '@/components/party/PartyStatusManager';
import PartyEvaluationModal from '@/components/party/PartyEvaluationModal';
import { useToast } from '@/components/ui/toast';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Party, PartyMember } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isLoggingOut } = useAuth();
  const toast = useToast();
  const { refetch: refetchPartyStatus } = usePartyStatus();
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);

  // 🎯 リアルタイム専用のパーティ管理（成功後反映）
  const { 
    parties, 
    loading, 
    error,
    refetch: refetchParties
  } = useRealtimeParties();

  // 元の統一退出フック（評価・確認ダイアログに対応）
  const { leaveParty, isLeaving } = usePartyLeave({
    onSuccess: async () => {
      console.log('🎉 退出成功 - UI更新開始');
      await Promise.all([
        refetchPartyStatus(),
        refetchParties()
      ]);
      console.log('✅ UI更新完了');
    },
    onError: (error) => {
      console.error('退出エラー:', error);
    },
    onRequiresEvaluation: (party, partyMembers) => {
      setSelectedParty({
        ...party,
        members: partyMembers as PartyMember[],
      });
      setIsEvaluationModalOpen(true);
      setIsLeaveConfirmDialogOpen(false);
    },
    onStateSync: async () => {
      console.log('🔄 状態同期 - UI更新開始');
      await Promise.all([
        refetchPartyStatus(),
        refetchParties()
      ]);
      console.log('✅ 状態同期完了');
    }
  });

  const evaluationModalRef = useRef(false);


  // パーティ退出確認ハンドラー（useRefで安定化）
  const leavePartyRef = useRef(leaveParty);
  leavePartyRef.current = leaveParty;

  const handleLeavePartyClick = useCallback(async (party: Party, skipConfirmation = false) => {
    console.log('🔍 退出クリック:', { partyId: party.id, skipConfirmation, hasBeenEstablished: party.hasBeenEstablished });
    setSelectedParty(party);
    
    // プレイ終了ボタンから呼ばれた場合（成立済みパーティ）
    if (skipConfirmation || party.hasBeenEstablished) {
      console.log('🎯 直接退出処理実行');
      // 直接partyを渡して状態更新の問題を回避
      try {
        setIsEvaluating(true);
        await leavePartyRef.current(party);
        setIsLeaveConfirmDialogOpen(false);
        setSelectedParty(null);
      } catch {
        // エラーは usePartyLeave内で処理済み
      } finally {
        setIsEvaluating(false);
      }
    } else {
      console.log('🎯 確認ダイアログ表示');
      setIsLeaveConfirmDialogOpen(true);
    }
  }, []);

  // 評価完了後の処理
  const handleEvaluationComplete = async () => {
    if (!selectedParty) return;
    
    try {
      // 評価完了後にUI更新
      console.log('🎉 評価完了 - UI更新開始');
      await Promise.all([
        refetchPartyStatus(),
        refetchParties()
      ]);
      console.log('✅ 評価完了後UI更新完了');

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
            isEvaluating={isEvaluating}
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
              disabled={isEvaluating || isLeaving}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/80"
            >
              {isEvaluating || isLeaving ? '処理中...' : '退出する'}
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
