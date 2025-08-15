'use client';

import { useEffect, useMemo, useRef } from 'react';
import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';
import PostHeader from '@/components/post/PostHeader';
import PostForm, { PostFormRef } from '@/components/post/PostForm';


export default function PostGamePage({ params }: { params: Promise<{ game: string }> }) {
  const resolvedParams = use(params);
  const { game: gameId } = resolvedParams;
  

  const searchParams = useSearchParams();
  const router = useRouter();
  const urlMode = searchParams.get('mode');
  const postFormRef = useRef<PostFormRef>(null);
  useRequireAuth({ redirectTo: '/auth/login' });
  
  // URLパラメータから直接ゲーム情報を取得（ハイドレーション不要）
  const game = ALL_GAMES.find((g) => g.id === gameId) || null;
  const modes = useMemo(() => 
    game ? (ALL_GAME_MODES.find((m) => m.gameId === gameId)?.modes ?? []) : [], 
    [game, gameId]
  );
  const modeId = urlMode || (modes[0]?.id ?? null);

  // ストアは参考程度に更新（必須ではない）
  useEffect(() => {
    if (game) {
      const state = useGameStore.getState();
      state.setGameAndModes(game, modes);
      if (urlMode) {
        state.setModeId(urlMode);
      }
    }
  }, [game, modes, urlMode]);

  const handleSubmitHost = () => {
    // フォームのプレビューモーダルを表示
    postFormRef.current?.triggerPreview();
  };

  const handleFormSubmit = () => {
    // TODO: 実際のAPI呼び出しを実装
    alert('パーティが作成されました！');
    router.push('/home');
  };

  const handleModeChange = (newModeId: string) => {
    // URLを更新
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('mode', newModeId);
    router.replace(`${window.location.pathname}?${newParams.toString()}`);
  };

  const handleGameChange = (newGameId: string) => {
    // 新しいゲームIDにリダイレクト
    router.push(`/post/${newGameId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <PostHeader 
        onSubmitHost={handleSubmitHost}
        game={game}
        modes={modes}
        modeId={modeId}
        onModeChange={handleModeChange}
        onGameChange={handleGameChange}
      />
      
      <main className="pt-32 pb-24">
        <PostForm 
          ref={postFormRef}
          onSubmit={handleFormSubmit}
          gameId={game?.id}
          modeId={modeId || undefined}
        />
      </main>
    </div>
  );
}
