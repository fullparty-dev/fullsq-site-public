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
  hideWhenParticipating?: boolean; // 参加中の場合にボタンを非表示にするかどうか（デフォルト: false）
}

export function CreatePartyButton({ gameId, className, hideWhenParticipating = false }: CreatePartyButtonProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { selectedGame } = useGameStore();
  const { status, refetch } = usePartyStatus();
  
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isPartyLimitDialogOpen, setIsPartyLimitDialogOpen] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  const handleCreateParty = useCallback(async () => {
    // イベント追跡はButtonコンポーネントで自動的に行われる
    
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }

    // 🔧 修正: 常に最新状態を確認してから判断（UXバグ対策）
    setIsCheckingStatus(true);
    
    try {
      // 最新のパーティ参加状況を取得
      const latestStatus = await refetch();
      
      // 参加中の場合はモーダル表示して終了
      if (latestStatus.isParticipating) {
        setIsPartyLimitDialogOpen(true);
        return;
      }
      
      // 参加していない場合のみ作成ページへ遷移
      const targetGameId = gameId || selectedGame?.id;
      
      if (targetGameId) {
        // 特定のゲームが指定されている場合はそのゲームの投稿ページに遷移
        router.push(`/post/${targetGameId}`);
      } else {
        // ゲームが選択されていない場合はゲーム選択ページに遷移
        router.push('/search');
      }
      
    } catch (_error) {
      // エラーが発生した場合は安全のためフォームを開かない
    } finally {
      setIsCheckingStatus(false);
    }
  }, [isAuthenticated, router, selectedGame?.id, gameId, refetch]);

  // 参加中の場合はボタンを非表示（hideWhenParticipatingがtrueの場合のみ）
  if (hideWhenParticipating && status?.isParticipating) {
    return null;
  }

  return (
    <>
      <Button
        onClick={handleCreateParty}
        disabled={isCheckingStatus}
        className={cn(
          'fixed bottom-24 right-6 w-14 h-14 rounded-full z-50 transition-all duration-200',
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-lg border border-amber-400/80',
          'hover:scale-105 active:scale-95',
          'flex items-center justify-center',
          '[&_svg]:!size-6',
          isCheckingStatus && 'opacity-50 cursor-not-allowed',
          className
        )}
      >
        {isCheckingStatus ? (
          <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          <Plus />
        )}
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
