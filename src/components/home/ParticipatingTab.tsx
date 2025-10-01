'use client';

import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useState, useCallback } from 'react';

import PartyEvaluationModal from '@/components/party/PartyEvaluationModal';
import PartyStatusManager from '@/components/party/PartyStatusManager';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { useParties as useParticipatingParties } from '@/hooks/useParticipatingParties';
import type { Party } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isLoggingOut } = useAuth();
  const toast = useToast();
  const { refetch: refetchPartyStatus } = usePartyStatus();
  const [isLeaveConfirmDialogOpen, setIsLeaveConfirmDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);

  // 🎯 リアルタイム専用のパーティ管理（成功後反映）
  const {
    parties,
    loading,
    error,
    refetch: refetchParties
  } = useParticipatingParties();

  // 🔄 手動更新機能は削除（APIベースで十分）

  // 🔄 完全統一: 全パーティで確認ダイアログなし（メモ化）
  const handleLeavePartyClick = useCallback(async (party: Party) => {
    if (party.hasBeenEstablished) {
      // 成立済みパーティ: APIを呼び出してpartyMembersを取得してから評価モーダル表示
      try {
        const token = await import('@/lib/auth').then(m => m.getAuthToken());
        const response = await fetch(`/api/party/${party.id}/leave`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.error || '退出に失敗しました');

        if (data.requiresEvaluation && data.partyMembers) {
          // 評価モーダルにpartyMembersを渡す
          setSelectedParty({ ...party, members: data.partyMembers });
          setIsEvaluationModalOpen(true);
        } else {
          // 評価不要の場合は直接退出
          await Promise.all([
            refetchPartyStatus(),
            refetchParties()
          ]);
          toast.success('パーティから退出しました');
        }

      } catch (error) {
        console.error('退出エラー:', error);
        toast.error(error instanceof Error ? error.message : '退出に失敗しました');
      }
    } else {
      // 未成立パーティ: 直接退出実行
      try {
        const token = await import('@/lib/auth').then(m => m.getAuthToken());
        const response = await fetch(`/api/party/${party.id}/leave`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.error || '退出に失敗しました');

        // 成功時のUI更新
        await Promise.all([
          refetchPartyStatus(),
          refetchParties()
        ]);

        toast.success('パーティから退出しました');

      } catch (error) {
        // エラーログは既にUIで通知するためconsoleは不要
        toast.error('退出に失敗しました', error instanceof Error ? error.message : undefined);
      }
    }
  }, [refetchPartyStatus, refetchParties, toast]);

  // 評価完了後の処理（メモ化）
  const handleEvaluationComplete = useCallback(async () => {
    try {
      await Promise.all([
        refetchPartyStatus(),
        refetchParties()
      ]);
    } catch (error) {
      // エラーログは既にUIで通知するためconsoleは不要
      toast.error('評価の完了に失敗しました', error instanceof Error ? error.message : undefined);
    } finally {
      setIsEvaluationModalOpen(false);
      setSelectedParty(null);
    }
  }, [refetchPartyStatus, refetchParties, toast]);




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
            onLeaveParty={() => {
              handleLeavePartyClick(party);
            }}
            isEvaluating={false}
          />
        ))}


      </div>

      {/* 評価モーダル */}
      {selectedParty && (
        <PartyEvaluationModal
          isOpen={isEvaluationModalOpen}
          onClose={() => {
            setIsEvaluationModalOpen(false);
            setSelectedParty(null);
          }}
          party={selectedParty}
          currentUserId={user?.id || ''}
          onComplete={handleEvaluationComplete}
          partyMembers={selectedParty?.members}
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
              onClick={async () => {
                if (selectedParty) {
                  // 成立済みパーティなら評価モーダルを直接表示
                  if (selectedParty.hasBeenEstablished) {
                    setIsLeaveConfirmDialogOpen(false);
                    setIsEvaluationModalOpen(true);
                  } else {
                    // 未成立パーティの直接退出処理
                    try {
                      const token = await import('@/lib/auth').then(m => m.getAuthToken());
                      const response = await fetch(`/api/party/${selectedParty.id}/leave`, {
                        method: 'POST',
                        headers: {
                          'Authorization': `Bearer ${token}`,
                          'Content-Type': 'application/json'
                        }
                      });
                      
                      const data = await response.json();
                      
                      if (!response.ok) throw new Error(data.error || '退出に失敗しました');
                      
                      // 成功時のUI更新
                      await Promise.all([
                        refetchPartyStatus(),
                        refetchParties()
                      ]);
                      
                      setIsLeaveConfirmDialogOpen(false);
                      setSelectedParty(null);
                      
                      toast.success('パーティから退出しました');
                      
                    } catch (error) {
                      toast.error('退出に失敗しました', error instanceof Error ? error.message : undefined);
                    }
                  }
                }
              }}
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
