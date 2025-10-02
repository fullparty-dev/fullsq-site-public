'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/store/useGameStore';
import { usePartyStatusStore } from '@/store/usePartyStatusStore';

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
  
  // 🚀 最適化: キャッシュベースの参加状況チェック
  const { isParticipating, isCacheValid } = usePartyStatusStore();
  const { refetch } = usePartyStatus(); // バックグラウンド更新用
  
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isPartyLimitDialogOpen, setIsPartyLimitDialogOpen] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);



  const handleCreateParty = useCallback(async () => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }

    // 🚀 最適化: キャッシュベースの高速チェック
    // キャッシュが有効な場合は即座にチェック
    if (isCacheValid()) {
      if (isParticipating()) {
        setIsPartyLimitDialogOpen(true);
        return;
      }
    } else {
      // キャッシュが古い場合は最新データでチェックしてから判定
      setIsCheckingStatus(true);
      try {
        const latestStatus = await refetch();
        if ((latestStatus as unknown as { isParticipating?: boolean; party?: unknown })?.isParticipating && (latestStatus as unknown as { isParticipating?: boolean; party?: unknown }).party) {
          setIsPartyLimitDialogOpen(true);
          setIsCheckingStatus(false);
          return;
        }
      } catch (_error) {
        // エラーが発生した場合は安全のためフォームを開かない
        // エラーログは既にUIで通知するためconsoleは不要
        setIsCheckingStatus(false);
        return;
      } finally {
        setIsCheckingStatus(false);
      }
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
  }, [isAuthenticated, router, selectedGame?.id, gameId, isParticipating, isCacheValid, refetch]);


  return (
    <>
      <Button
        onClick={handleCreateParty}
        disabled={isCheckingStatus}
        className={cn(
          'fixed bottom-24 right-6 w-14 h-14 rounded-full z-50 transition-all duration-200',
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-lg',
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
