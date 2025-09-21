'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useGameStore } from '@/store/useGameStore';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { Button } from './button';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './dialog';
// import { AuthRequiredDialog } from './auth-required-dialog';
// import { PartyLimitDialog } from './party-limit-dialog';

interface CreatePartyButtonProps {
  gameId?: string; // 特定のゲームIDが指定されている場合（検索ページなど）
  className?: string;
}

export function CreatePartyButton({ gameId, className }: CreatePartyButtonProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { selectedGame } = useGameStore();
  const { refetch: refetchPartyStatus } = usePartyStatus();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isPartyLimitDialogOpen, setIsPartyLimitDialogOpen] = useState(false);



  const handleCreateParty = useCallback(async () => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }

    // パーティ状況を最新に更新
    const latestPartyStatus = await refetchPartyStatus();
    
    // 最新の状態を直接チェック
    const currentIsParticipating = latestPartyStatus?.isParticipating && latestPartyStatus.party;
    if (currentIsParticipating) {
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
  }, [isAuthenticated, router, selectedGame?.id, gameId, refetchPartyStatus]);


  return (
    <>
      <Button
        onClick={handleCreateParty}
        className={cn(
          'fixed bottom-24 right-6 w-14 h-14 rounded-full z-50 transition-all duration-200',
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-lg',
          'hover:scale-105 active:scale-95',
          'flex items-center justify-center',
          '[&_svg]:!size-6',
          className
        )}
      >
        <Plus />
      </Button>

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
              onClick={() => {
                setIsAuthDialogOpen(false);
                router.push('/auth/login');
              }}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              ログイン
            </Button>
            <Button 
              onClick={() => {
                setIsAuthDialogOpen(false);
                router.push('/auth/register');
              }}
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
            既に他のパーティに参加しているため、新しいパーティを作成できません。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => {
                router.push('/home/participating');
                setIsPartyLimitDialogOpen(false);
              }}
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
