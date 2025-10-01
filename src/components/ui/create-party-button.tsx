'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/store/useGameStore';

import { AuthRequiredDialog } from './auth-required-dialog';
import { Button } from './button';
import { PartyLimitDialog } from './party-limit-dialog';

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
      <AuthRequiredDialog
        isOpen={isAuthDialogOpen}
        onClose={() => setIsAuthDialogOpen(false)}
        action="create"
      />

      {/* パーティ作成制限ダイアログ */}
      <PartyLimitDialog
        isOpen={isPartyLimitDialogOpen}
        onClose={() => setIsPartyLimitDialogOpen(false)}
        action="create"
      />
    </>
  );
}
