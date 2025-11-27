'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';

import SoloSqForm, { SoloSqFormData, SoloSqFormRef } from '@/components/solosq/SoloSqForm';
import SoloSqHeader from '@/components/solosq/SoloSqHeader';
import SoloSqWaitingCard from '@/components/solosq/SoloSqWaitingCard';
import { ProtectedAuthGuard } from '@/components/ui/auth-guard';
import { LoginRequiredFallback } from '@/components/ui/login-required-fallback';
import { useGameMasterData } from '@/hooks/useGameMasterData';
import { useGameStore } from '@/store/useGameStore';
import GameSelectionScreen from '@/components/game/GameSelectionScreen';
import { useToast } from '@/components/ui/toast';
import { SoloSqIcon } from '@/components/ui/solosq-icon';
import { authFetch } from '@/lib/auth';
import { useRealtime } from '@/hooks/useRealtime';
import { useAuth } from '@/hooks/useAuth';
import { useParties as useParticipatingParties } from '@/hooks/useParticipatingParties';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

function SoloSqPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [waitingData, setWaitingData] = useState<{
    gameId: string;
    modeId: string;
    maxMembers: number;
    rankRange: [number, number];
    acceptedDevices: string[];
    vcTool: string;
    styleTags: string[];
    ageGroup: string;
    roles: string[];
    startTime: string;
    createdAt: string;
  } | null>(null);
  const soloSqFormRef = useRef<SoloSqFormRef>(null);
  
  // 参加中のパーティをチェック
  const { parties: participatingParties, loading: participatingPartiesLoading } = useParticipatingParties();
  
  // URLパラメータを取得
  const urlGameId = searchParams?.get('game') || null;
  const urlMode = searchParams?.get('mode') || null;
  
  // ストアからゲーム選択状態を取得
  const { selectedGame } = useGameStore();
  
  // ゲーム関連マスターデータを取得
  const { data: gameMasterData } = useGameMasterData();
  
  // ゲームIDを決定（URLパラメータ > ストア > null）
  const gameId = urlGameId || selectedGame?.id || null;
  
  // ゲーム情報を取得
  const game = gameId ? (gameMasterData?.games.find((g) => g.id === gameId) || null) : null;
  const rawModes = useMemo(() => 
    game ? (gameMasterData?.modes?.filter((m) => m.gameId === gameId) ?? []) : [],
    [game, gameId, gameMasterData]
  );
  
  // modesをdisplayOrderでソートしてからmodeIdベースに変換
  // SoloSqでは「その他」モードを除外し、カジュアルとランクのみ表示
  const modes = useMemo(() => 
    rawModes
      .filter(m => m.modeId !== 'other') // 「その他」を除外
      .sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
      .map(m => ({ id: m.modeId, name: m.name })),
    [rawModes]
  );
  
  // ストアからモードIDを取得（URLパラメータより優先）
  const { selectedModeId } = useGameStore();
  const rawModeId = urlMode || selectedModeId || (modes[0]?.id ?? null);
  
  // 「その他」モードが選択されている場合は、ランクに切り替え
  const modeId = rawModeId === 'other' 
    ? (modes.find(m => m.id === 'rank')?.id || (modes[0]?.id ?? null))
    : rawModeId;
  
  // 「その他」から切り替えた場合はURLを更新
  useEffect(() => {
    if (rawModeId === 'other' && modeId && modeId !== 'other' && urlMode === 'other') {
      const newParams = new URLSearchParams(searchParams?.toString() || '');
      newParams.set('mode', modeId);
      router.replace(`/solosq?${newParams.toString()}`);
    }
  }, [rawModeId, modeId, urlMode, searchParams, router]);

  // ストアからゲームを復元した場合、URLパラメータに反映
  useEffect(() => {
    if (!urlGameId && selectedGame?.id && gameMasterData) {
      const restoredGame = gameMasterData.games.find((g) => g.id === selectedGame.id);
      if (restoredGame) {
        const newParams = new URLSearchParams(searchParams?.toString() || '');
        newParams.set('game', selectedGame.id);
        if (!newParams.has('mode') && selectedModeId) {
          newParams.set('mode', selectedModeId);
        }
        router.replace(`/solosq?${newParams.toString()}`);
      }
    }
  }, [urlGameId, selectedGame, gameMasterData, selectedModeId, searchParams, router]);

  // ストアを更新
  useEffect(() => {
    if (game) {
      const state = useGameStore.getState();
      state.setGameAndModes(game, modes);
      if (urlMode) {
        state.setModeId(urlMode);
      }
    }
  }, [game, modes, urlMode]);

  const handleModeChange = (newModeId: string) => {
    // ストアを更新
    useGameStore.getState().setModeId(newModeId);
    
    // URLを更新
    const newParams = new URLSearchParams(searchParams?.toString() || '');
    newParams.set('mode', newModeId);
    router.replace(`/solosq?${newParams.toString()}`);
  };


  const handleGameChange = (newGameId: string) => {
    // 新しいゲームIDにURLを更新
    const newParams = new URLSearchParams();
    if (urlMode) newParams.set('mode', urlMode);
    newParams.set('game', newGameId);
    router.push(`/solosq?${newParams.toString()}`);
    
    // ストアも更新
    const newGame = gameMasterData?.games.find((g) => g.id === newGameId);
    const newRawModes = newGame ? (gameMasterData?.modes?.filter((m) => m.gameId === newGameId) ?? []) : [];
    if (newGame) {
      const mappedModes = newRawModes.map(m => ({ id: m.modeId, name: m.name }));
      useGameStore.getState().setGameAndModes(newGame, mappedModes);
    }
  };

  const handleStartMatching = () => {
    // フォームのsubmitをトリガー
    soloSqFormRef.current?.triggerSubmit();
  };

  const handleFormSubmit = async (formData: SoloSqFormData) => {
    setIsSubmitting(true);
    
    try {
      const response = await authFetch('/api/solosq/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameId: formData.gameId,
          modeId: formData.modeId,
          maxMembers: formData.maxMembers,
          rankRange: formData.rankRange,
          acceptedDevices: formData.acceptedDevices,
          vcTool: formData.vcTool,
          styleTags: formData.styleTags,
          ageGroup: formData.ageGroup,
          roles: formData.roles,
          startTime: 'now'
        })
      });

      const data = await response.json();
      
      if (data.success) {
        toast.success('マッチングを開始しました！');
        
        // 待機画面を表示
        setIsWaiting(true);
        setWaitingData({
          gameId: formData.gameId,
          modeId: formData.modeId,
          maxMembers: formData.maxMembers,
          rankRange: formData.rankRange,
          acceptedDevices: formData.acceptedDevices,
          vcTool: formData.vcTool,
          styleTags: formData.styleTags,
          ageGroup: formData.ageGroup,
          roles: formData.roles,
          startTime: 'now',
          createdAt: new Date().toISOString()
        });
      } else {
        toast.error('エラー', data.error || 'マッチングの開始に失敗しました');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'マッチングの開始に失敗しました';
      toast.error('エラー', errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelMatching = async () => {
    try {
      const response = await authFetch('/api/solosq/cancel', {
        method: 'POST'
      });

      const data = await response.json();
      
      if (data.success) {
        toast.success('マッチングをキャンセルしました');
        setIsWaiting(false);
        setWaitingData(null);
      } else {
        toast.error('エラー', data.error || 'マッチングのキャンセルに失敗しました');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'マッチングのキャンセルに失敗しました';
      toast.error('エラー', errorMessage);
    }
  };

  const { isAuthenticated } = useAuth();

  // マッチング成功通知を受信
  const handleMatchSuccess = useCallback((data: unknown) => {
    // データ構造: { type: 'solosq_match_success', partyId: string, message: string }
    const eventData = data as {
      type?: string;
      partyId?: string;
      message?: string;
    };
    
    if (eventData.type === 'solosq_match_success' && eventData.partyId) {
      toast.success('マッチングが成立しました！');
      // 待機状態を解除
      setIsWaiting(false);
      setWaitingData(null);
      // 参加中パーティページに遷移
      router.push('/home/participating');
    }
  }, [router, toast]);

  // リアルタイム通知をリッスン
  useRealtime(
    {
      match: handleMatchSuccess
    },
    isAuthenticated && isWaiting
  );

  // ページ読み込み時に待機状態をチェック
  useEffect(() => {
    const checkWaitingStatus = async () => {
      try {
        const response = await authFetch('/api/solosq/status');
        const data = await response.json();
        
        if (data.success && data.isWaiting && data.queueEntry) {
          setIsWaiting(true);
          
          // rankRangeを[number, number]に変換
          // データベースにはrankId配列として保存されているので、インデックスに変換
          let rankRange: [number, number] = [0, 7]; // デフォルト値
          if (data.queueEntry.rankRange && data.queueEntry.rankRange.length > 0 && gameMasterData) {
            const gameRanks = gameMasterData.ranks
              ?.filter(rank => rank.gameId === data.queueEntry.gameId)
              .sort((a, b) => a.order - b.order) || [];
            
            if (gameRanks.length > 0) {
              const rankIds = data.queueEntry.rankRange;
              const indices = rankIds
                .map((rankId: string) => gameRanks.findIndex(r => r.rankId === rankId))
                .filter((idx: number) => idx !== -1);
              
              if (indices.length > 0) {
                const minIndex = Math.min(...indices);
                const maxIndex = Math.max(...indices);
                rankRange = [minIndex, maxIndex];
              }
            }
          }
          
          setWaitingData({
            gameId: data.queueEntry.gameId,
            modeId: data.queueEntry.modeId,
            maxMembers: data.queueEntry.maxMembers,
            rankRange,
            acceptedDevices: data.queueEntry.acceptedDevices || [],
            vcTool: data.queueEntry.vcTool,
            styleTags: data.queueEntry.styleTags || ['any'],
            ageGroup: data.queueEntry.ageGroup || 'any',
            roles: data.queueEntry.roles || [],
            startTime: 'now',
            createdAt: data.queueEntry.createdAt
          });
        }
      } catch (_error) {
        // エラーは無視（初回アクセス時など）
      }
    };

    if (isAuthenticated) {
      void checkWaitingStatus();
    }
  }, [isAuthenticated, gameMasterData]);

  // ポーリングは削除
  // 理由：
  // 1. 新しいユーザーが来るたびに即座にマッチング処理が実行される
  // 2. Cronで1分ごとに補完（レースコンディション、エラー時のリカバリー、期限切れのクリーンアップ）
  // 3. ポーリングはサーバー負荷が高く、実質的に不要

  // バナーの高さを測定するためのref
  const bannerRef = useRef<HTMLDivElement>(null);
  
  // バナーの高さをCSS変数として設定
  useEffect(() => {
    const updateBannerHeight = () => {
      if (bannerRef.current) {
        const height = bannerRef.current.offsetHeight;
        document.documentElement.style.setProperty('--banner-height', `${height}px`);
      }
    };
    
    updateBannerHeight();
    window.addEventListener('resize', updateBannerHeight);
    
    return () => {
      window.removeEventListener('resize', updateBannerHeight);
    };
  }, []);

  // SoloSq説明バナー（共通コンポーネント）
  const SoloSqBanner = React.forwardRef<HTMLDivElement>((_props, ref) => (
    <div 
      ref={ref}
      className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 border-b border-border/50 backdrop-blur-sm"
    >
      <div className="max-w-7xl mx-auto px-4 py-2 sm:py-3">
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          <SoloSqIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-400" />
          <p className="text-xs sm:text-sm font-semibold text-foreground">
            <span className="text-blue-400">SoloSq</span>
            <span className="text-muted-foreground mx-1">-</span>
            <span className="text-foreground">ソロ勢を自動でマッチング</span>
          </p>
        </div>
      </div>
    </div>
  ));
  
  SoloSqBanner.displayName = 'SoloSqBanner';

  // 参加中のパーティがある場合は専用メッセージ画面を表示
  if (!participatingPartiesLoading && participatingParties && participatingParties.length > 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 justify-center">
                <SoloSqIcon scale={0.8} />
                SoloSq - パーティ参加中
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-muted-foreground">
                既にパーティに参加中のため、SoloSqのマッチングを開始できません。
              </p>
              <p className="text-sm text-muted-foreground">
                現在のパーティから退出してから、再度お試しください。
              </p>
              <div className="pt-4">
                <Button
                  onClick={() => router.push('/home/participating')}
                  className="w-full"
                >
                  参加中のパーティを確認
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ゲームが選択されていない場合
  if (!gameId || !game) {
    return (
      <div className="min-h-screen bg-background">
        <SoloSqBanner ref={bannerRef} />
        <div style={{ paddingTop: '50px' }}>
          <GameSelectionScreen
            title="ゲームを選んでマッチング"
            description="まずはプレイしたいゲームを選択してください。次の画面でマッチング条件を設定できます。"
            onSelect={handleGameChange}
          />
        </div>
      </div>
    );
  }

  // 待機中の場合は待機画面を表示
  if (isWaiting && waitingData) {
    return (
      <div className="min-h-screen bg-background">
        <SoloSqBanner ref={bannerRef} />
        <div style={{ paddingTop: '50px' }}>
          <SoloSqWaitingCard 
            matchData={waitingData}
            onCancel={handleCancelMatching}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SoloSqBanner ref={bannerRef} />

      <SoloSqHeader 
        onStartMatching={handleStartMatching}
        game={game}
        modes={modes}
        modeId={modeId}
        onModeChange={handleModeChange}
        onGameChange={handleGameChange}
        isSubmitting={isSubmitting}
      />
      
      <main className="pb-18" style={{ paddingTop: '140px' }}>
        <div className="max-w-2xl mx-auto p-4">
          <SoloSqForm 
            ref={soloSqFormRef}
            gameId={game.id}
            {...(modeId ? { modeId } : {})}
            onSubmit={handleFormSubmit}
            onSubmittingChange={setIsSubmitting}
          />
      </div>
      </main>
    </div>
  );
}

export default function SoloSqPage() {
  const fallback = (
    <LoginRequiredFallback
      description="SoloSqを利用するにはアカウントが必要です。"
    />
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <SoloSqPageContent />
    </ProtectedAuthGuard>
  );
}
