'use client';

import { useState, useRef } from 'react';
import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { usePartyPolling } from '@/hooks/usePartyPolling';
import { getAuthToken } from '@/lib/auth';
import PartyStatusManager from '@/components/party/PartyStatusManager';
import PartyEvaluationModal from '@/components/party/PartyEvaluationModal';
import { useToast } from '@/components/ui/toast';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Party } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isInitialized, isLoggingOut } = useAuth();
  const toast = useToast();
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
  const [evaluationType, setEvaluationType] = useState<'leave'>('leave');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const evaluationModalRef = useRef(false);



  // パーティ成立判定関数
  const isPartyEstablished = (party: Party) => {
    const activeMembers = party.members?.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    ) || []
    const activeMemberCount = activeMembers.length
    
    const isFullParty = party.requireFull && activeMemberCount === party.maxMembers
    const isPartialParty = !party.requireFull && activeMemberCount >= 2
    
    // スケジュール開始パーティの場合は開始時刻も考慮（ただし最低2人は必要）
    if (!party.requireFull && activeMemberCount >= 2) {
      const startDate = new Date(party.startAt);
      const now = new Date();
      const diffMinutes = Math.floor((startDate.getTime() - now.getTime()) / (1000 * 60));
      const isStartTimeReached = diffMinutes <= 5;
      
      // 開始時刻に達していれば成立
      if (isStartTimeReached) {
        return true;
      }
    }
    
    return isFullParty || isPartialParty
  }

  // リアルタイム接続（フォールバック用）

  // ポーリングを使用してパーティ情報を監視
  const { parties, loading, error, refetch } = usePartyPolling({
    intervalMs: 2000 // 2秒間隔で監視
  });

  // リアルタイム更新の設定（実際の更新はポーリングに任せる）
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
      if (memberId === user?.id) {
        toast.info('パーティから退出しました');
      }
      refetch();
    }
  });

  // パーティ退出確認ハンドラー
  const handleLeavePartyClick = (party: Party, skipConfirmation = false) => {
    setSelectedParty(party);
    
    // プレイ終了ボタンから呼ばれた場合は直接評価画面に遷移
    if (skipConfirmation) {
      handleLeavePartyConfirm();
    } else {
      setIsLeaveConfirmDialogOpen(true);
    }
  };





  // 評価完了後の処理
  const handleEvaluationComplete = async () => {
    if (!selectedParty) return;
    
    try {
      // 評価完了後、実際の退出処理を実行
      const response = await fetch(`/api/party/${selectedParty.id}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        },
        body: JSON.stringify({
          isEvaluationComplete: true
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティからの退出に失敗しました');
      }

      // 成功時の処理
      toast.success('パーティから退出しました');
      await refetch();

    } catch (error) {
      console.error('評価完了後の退出エラー:', error);
      toast.error('パーティからの退出に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setIsEvaluationModalOpen(false);
      evaluationModalRef.current = false;
      setSelectedParty(null);
      setIsEvaluating(false);
    }
  };

  // 退出後の評価画面表示処理
  const handleLeavePartyConfirm = async () => {
    if (!selectedParty) return;
    
    setIsEvaluating(true);
    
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

      // 評価が必要な場合は評価画面を表示
      if (data.requiresEvaluation) {
        setEvaluationType(data.action);
        // 退出時点でのパーティ情報を保存
        setSelectedParty({
          ...selectedParty,
          members: data.partyMembers || selectedParty.members
        });
        setIsEvaluationModalOpen(true);
        setIsLeaveConfirmDialogOpen(false);
        setIsEvaluating(false); // 評価画面が開いたらローディング状態をリセット
      } else {
        // 評価が不要な場合は通常の退出処理
        toast.success('パーティから退出しました');
        await refetch();
      }

    } catch (error) {
      console.error('退出エラー:', error);
      toast.error('パーティからの退出に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setIsLeaveConfirmDialogOpen(false);
      setIsEvaluating(false);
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
          evaluationType={evaluationType}
          onComplete={handleEvaluationComplete}
        />
      )}

      {/* 退出確認モーダル */}
      <Dialog open={isLeaveConfirmDialogOpen} onOpenChange={setIsLeaveConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            {selectedParty && isPartyEstablished(selectedParty)
              ? 'パーティを終了しますか？'
              : 'このパーティから退出しますか？'
            }
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            {selectedParty && isPartyEstablished(selectedParty)
              ? 'パーティから退出すると、一緒にプレイしたメンバーを評価できます。'
              : '退出すると、このパーティに参加できなくなります。'
            }
          </DialogDescription>
          

          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLeavePartyConfirm}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/80"
            >
              退出する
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
