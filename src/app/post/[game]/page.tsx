'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { use } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import PostForm, { PostFormRef } from '@/components/post/PostForm';
import PostHeader from '@/components/post/PostHeader';
import { ProtectedAuthGuard } from '@/components/ui/auth-guard';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useMasterData } from '@/hooks/useMasterData';
import { useGameStore } from '@/store/useGameStore';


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
  
  // マスターデータを取得
  const { data: masterData, loading: masterDataLoading } = useMasterData();
  
  // URLパラメータから直接ゲーム情報を取得（ハイドレーション不要）
  const game = masterData?.games.find((g) => g.id === gameId) || null;
  const rawModes = useMemo(() => 
    game ? (masterData?.modes?.filter((m) => m.gameId === gameId) ?? []) : [],
    [game, gameId, masterData]
  );
  // modesをdisplayOrderでソートしてからmodeIdベースに変換（TabHeaderで使用するため）
  const modes = useMemo(() => 
    rawModes
      .sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
      .map(m => ({ id: m.modeId, name: m.name })),
    [rawModes]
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
    const newGame = masterData?.games.find((g) => g.id === newGameId);
    const newRawModes = newGame ? (masterData?.modes?.filter((m) => m.gameId === newGameId) ?? []) : [];
    if (newGame) {
      // modesをmodeIdベースに変換
      const mappedModes = newRawModes.map(m => ({ id: m.modeId, name: m.name }));
      useGameStore.getState().setGameAndModes(newGame, mappedModes);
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

  if (masterDataLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(var(--system-gray-800))] mx-auto mb-4"></div>
          <p className="text-[hsl(var(--system-gray-600))]">マスターデータを読み込み中...</p>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[hsl(var(--system-gray-800))] mb-4">ゲームが見つかりません</h1>
          <p className="text-[hsl(var(--system-gray-600))] mb-6">指定されたゲームが存在しません。</p>
          <Button onClick={() => router.push('/')} variant="outline">
            ホームに戻る
          </Button>
        </div>
      </div>
    );
  }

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
            {...(game?.id ? { gameId: game.id } : {})}
            {...(modeId ? { modeId } : {})}
            startTime={urlStartTime}
            onSubmittingChange={setIsSubmitting}
          />
        </main>
      </div>
    </ProtectedAuthGuard>
  );
}
