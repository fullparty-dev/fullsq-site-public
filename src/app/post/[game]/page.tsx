'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';
import PostHeader from '@/components/post/PostHeader';
import PostForm, { PostFormRef } from '@/components/post/PostForm';
import { useToast } from '@/components/ui/toast';
import { ProtectedAuthGuard } from '@/components/ui/auth-guard';
import { Button } from '@/components/ui/button';


export default function PostGamePage({ params }: { params: Promise<{ game: string }> }) {
  const resolvedParams = use(params);
  const { game: gameId } = resolvedParams;
  

  const searchParams = useSearchParams();
  const router = useRouter();
  const postFormRef = useRef<PostFormRef>(null);
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false); // 投稿処理中の状態を追加
  
  // URLパラメータを安全に取得
  const urlMode = searchParams?.get('mode') || null;
  const urlStartTime = searchParams?.get('start') || 'now';
  
  // 初期ロード時にURLパラメータが設定されていない場合、デフォルト値を設定
  useEffect(() => {
    if (searchParams && !searchParams.get('start')) {
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.set('start', 'now');
      router.replace(`${window.location.pathname}?${newParams.toString()}`);
    }
  }, [searchParams, router]);
  
  // URLパラメータから直接ゲーム情報を取得（ハイドレーション不要）
  const game = ALL_GAMES.find((g) => g.id === gameId) || null;
  const modes = useMemo(() => 
    game ? (ALL_GAME_MODES.find((m) => m.gameId === gameId)?.modes ?? []) : [], 
    [game, gameId]
  );
  
  // ストアからモードIDを取得（URLパラメータより優先）
  const { selectedModeId } = useGameStore();
  const modeId = urlMode || selectedModeId || (modes[0]?.id ?? null);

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
    // PostFormコンポーネント内でAPI呼び出しが実行される
    // この関数は成功時のコールバックとして使用される
    setIsSubmitting(true); // 投稿処理開始
    toast.success('パーティが作成されました！');
    router.push('/home/participating');
  };

  const handleModeChange = (newModeId: string) => {
    // ストアを更新
    useGameStore.getState().setModeId(newModeId);
    
    // URLを更新
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('mode', newModeId);
    router.replace(`${window.location.pathname}?${newParams.toString()}`);
  };

  const handleStartTimeChange = (newStartTime: string) => {
    // URLを更新
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('start', newStartTime);
    router.replace(`${window.location.pathname}?${newParams.toString()}`);
  };

  const handleGameChange = (newGameId: string) => {
    // 新しいゲームIDにリダイレクト（開始時刻も引き継ぐ）
    const newParams = new URLSearchParams();
    if (urlMode) newParams.set('mode', urlMode);
    if (urlStartTime) newParams.set('start', urlStartTime);
    const queryString = newParams.toString();
    router.push(`/post/${newGameId}${queryString ? `?${queryString}` : ''}`);
    
    // ストアも更新（新しいゲームページで読み込まれる）
    const newGame = ALL_GAMES.find((g) => g.id === newGameId);
    const newModes = newGame ? (ALL_GAME_MODES.find((m) => m.gameId === newGameId)?.modes ?? []) : [];
    if (newGame) {
      useGameStore.getState().setGameAndModes(newGame, newModes);
    }
  };

  const fallback = (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">ログインが必要です</h2>
        <p className="text-muted-foreground mb-4">
          パーティを投稿するにはアカウントが必要です。
        </p>
        <Button asChild>
          <a href="/auth/login">ログイン</a>
        </Button>
      </div>
    </div>
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="min-h-screen bg-background">
        <PostHeader 
          onSubmitHost={handleSubmitHost}
          game={game}
          modes={modes}
          modeId={modeId}
          onModeChange={handleModeChange}
          onGameChange={handleGameChange}
          onStartTimeChange={handleStartTimeChange}
          defaultStart={urlStartTime}
          isSubmitting={isSubmitting}
        />
        
        <main className="pb-18" style={{ paddingTop: '94px' }}>
          <PostForm 
            ref={postFormRef}
            onSubmit={handleFormSubmit}
            gameId={game?.id}
            modeId={modeId || undefined}
            startTime={urlStartTime}
            onSubmittingChange={setIsSubmitting}
          />
        </main>
      </div>
    </ProtectedAuthGuard>
  );
}
