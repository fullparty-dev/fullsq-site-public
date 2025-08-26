'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useGameStore } from '@/store/useGameStore';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { CreatePartyButton as FloatingActionButton } from './floating-action-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './dialog';
import { Button } from './button';

interface CreatePartyButtonProps {
  gameId?: string; // 特定のゲームIDが指定されている場合（検索ページなど）
  className?: string;
}

export function CreatePartyButton({ gameId, className }: CreatePartyButtonProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { selectedGame } = useGameStore();
  const { status: partyStatus } = usePartyStatus();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isPartyLimitDialogOpen, setIsPartyLimitDialogOpen] = useState(false);

  const handleCreateParty = useCallback(async () => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }

    // 既にパーティに参加している場合は制限を表示
    if (partyStatus?.isParticipating && partyStatus.party) {
      setIsPartyLimitDialogOpen(true);
      return;
    }

    // ゲームIDの決定
    const targetGameId = gameId || selectedGame?.id;
    
    if (targetGameId) {
      // 特定のゲームが指定されている場合はそのゲームの投稿ページに遷移
      router.push(`/post/${targetGameId}`);
    } else {
      // ゲームが選択されていない場合はゲーム選択ページに遷移
      router.push('/search');
    }
  }, [isAuthenticated, router, selectedGame, partyStatus, gameId]);

  const handleLoginClick = () => {
    setIsAuthDialogOpen(false);
    router.push('/auth/login');
  };

  const handleSignupClick = () => {
    setIsAuthDialogOpen(false);
    router.push('/auth/register');
  };

  const handleGoToParty = () => {
    // /homeの参加中タブに遷移
    router.push('/home');
    setIsPartyLimitDialogOpen(false);
  };

  return (
    <>
      <FloatingActionButton onClick={handleCreateParty} className={className} />

      {/* 認証ダイアログ */}
      <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            アカウントが必要です
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            パーティを投稿するには、アカウントにログインする必要があります。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLoginClick}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              ログイン
            </Button>
            <Button 
              onClick={handleSignupClick}
              variant="outline"
              className="w-full"
            >
              新規登録
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* パーティ作成制限ダイアログ */}
      <Dialog open={isPartyLimitDialogOpen} onOpenChange={setIsPartyLimitDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            パーティ作成制限
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            {partyStatus?.party?.isHost 
              ? `既に「${partyStatus?.party?.gameTitle}」のパーティを主催しているため、新しいパーティを作成できません。`
              : `既に「${partyStatus?.party?.gameTitle}」のパーティに参加しているため、新しいパーティを作成できません。`
            }
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleGoToParty}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              現在のパーティを確認
            </Button>
            <Button 
              onClick={() => setIsPartyLimitDialogOpen(false)}
              variant="outline"
              className="w-full"
            >
              キャンセル
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
