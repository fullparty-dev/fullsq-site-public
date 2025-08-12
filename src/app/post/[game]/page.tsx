'use client';

import { useEffect } from 'react';
import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';
import PostHeader from '@/components/post/PostHeader';
import PostForm from '@/components/post/PostForm';
import { useHydration } from '@/hooks/useHydration';

export default function PostGamePage({ params }: { params: Promise<{ game: string }> }) {
  const resolvedParams = use(params);
  const { game: gameId } = resolvedParams;
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlMode = searchParams.get('mode');
  const { isReady } = useRequireAuth({ redirectTo: '/auth/login' });
  
  const game = useGameStore((s) => s.selectedGame);
  const modeId = useGameStore((s) => s.selectedModeId);
  const hasHydrated = useHydration();

  // URLパラメータからゲームとモードを設定
  useEffect(() => {
    if (!hasHydrated) return;
    
    const found = ALL_GAMES.find((g) => g.id === gameId);
    if (found) {
      const modes = ALL_GAME_MODES.find((m) => m.gameId === gameId)?.modes ?? [];
      const state = useGameStore.getState();
      if (state.selectedGame?.id !== found.id || JSON.stringify(state.selectedModes) !== JSON.stringify(modes)) {
        state.setGameAndModes(found, modes);
      }
    }
  }, [hasHydrated, gameId]);

  useEffect(() => {
    if (urlMode) {
      useGameStore.getState().setModeId(urlMode);
    }
  }, [urlMode]);

  const handleSubmitHost = () => {
    // TODO: 実際のAPI呼び出しを実装
    alert('パーティが作成されました！');
    router.push('/home');
  };

  const handleFormSubmit = () => {
    // TODO: 実際のAPI呼び出しを実装
    alert('パーティが作成されました！');
    router.push('/home');
  };

  // 未認証または初期化中は何も表示しない（リダイレクト中）
  if (!hasHydrated || !isReady) {
    return (
      <div className="min-h-screen bg-background">
        <div className="pt-32 pb-24">
          <div className="max-w-2xl mx-auto p-4">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded mb-4"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PostHeader onSubmitHost={handleSubmitHost} />
      
      <main className="pt-32 pb-24">
        <PostForm 
          onSubmit={handleFormSubmit}
          gameId={game?.id}
          modeId={modeId || undefined}
        />
      </main>
    </div>
  );
}
