'use client';
import { Construction, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useMemo, useCallback } from 'react';

import { useMasterData } from '@/hooks/useMasterData';
import { useGameStore } from '@/store/useGameStore';
import type { Game } from '@prisma/client';


export default function GameSelectCard({
  onSelect,
  disableNavigation = false,
}: {
  onSelect?: (id: string) => void;
  disableNavigation?: boolean;
}) {
  const router = useRouter();
  const { data: masterData, loading: masterDataLoading } = useMasterData();

  // APEX、VALORANT、OW2以外のゲームは開発中（条件分岐の前に定義）
  const isDevelopmentGame = useCallback((gameId: string) => !['apex', 'valorant', 'ow2'].includes(gameId), []);

  // すべてのhooksを条件分岐の前に配置
  const sortedGames = useMemo(() => {
    if (!masterData?.games) return [];
    
    return [...masterData.games].sort((a, b) => {
      const aIsDev = isDevelopmentGame(a.id);
      const bIsDev = isDevelopmentGame(b.id);
      
      // 有効なゲーム優先、開発中ゲームは後回し
      if (aIsDev && !bIsDev) return 1;
      if (!aIsDev && bIsDev) return -1;
      
      // 同じ状態の場合は名前順
      return a.name.localeCompare(b.name, 'ja');
    });
  }, [masterData?.games, isDevelopmentGame]);

  const { availableGames, developmentGames } = useMemo(() => ({
    availableGames: sortedGames.filter(game => !isDevelopmentGame(game.id)),
    developmentGames: sortedGames.filter(game => isDevelopmentGame(game.id))
  }), [sortedGames, isDevelopmentGame]);

  if (masterDataLoading) {
    return (
      <div className="relative rounded-2xl border border-border/80 bg-card/60 p-6">
        <div className="space-y-6 opacity-40 blur-[1px]" aria-hidden="true">
          <div>
            <div className="h-4 bg-muted rounded w-16 mb-3 animate-pulse"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="animate-pulse bg-muted rounded-lg h-20"></div>
              <div className="animate-pulse bg-muted rounded-lg h-20"></div>
              <div className="animate-pulse bg-muted rounded-lg h-20"></div>
            </div>
          </div>
          <div>
            <div className="h-4 bg-muted rounded w-12 mb-3 animate-pulse"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="animate-pulse bg-muted rounded-lg h-20"></div>
              <div className="animate-pulse bg-muted rounded-lg h-20"></div>
            </div>
          </div>
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-secondary" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">ゲームを読み込み中</p>
          <p className="mt-1 text-xs text-muted-foreground">
            未キャッシュの場合は数秒お待ちください
          </p>
        </div>
      </div>
    );
  }

  if (!masterData) {
    return (
      <div className="p-4">
        <p className="text-sm text-destructive">ゲームデータの読み込みに失敗しました</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 利用可能なゲーム */}
      {availableGames.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">利用可能</h3>
          <div className="grid grid-cols-2 gap-4">
            {availableGames.map((game: Game) => {
              return (
                <div key={game.id} className="relative">
                  <button
                    onClick={async () => {
                      // まず onSelect コールバックを実行
                      if (onSelect) {
                        onSelect(game.id);
                      }
                      
                      // ストア更新は任意（必須ではない）
                      try {
                        const modes = masterData?.modes?.filter((m) => m.gameId === game.id) ?? [];
                        // modesをmodeIdベースに変換
                        const mappedModes = modes.map(m => ({ id: m.modeId, name: m.name }));
                        useGameStore.getState().setGameAndModes(game, mappedModes);
                      } catch {
                        // ストア更新エラーは無視
                      }
                      
                      if (!disableNavigation) {
                        router.push(`/search/${game.id}`);
                      }
                    }}
                    className="flex flex-col items-center justify-center rounded-xl p-3 h-20 w-full transition-all duration-200 bg-secondary hover:scale-105 hover:bg-accent hover:shadow-lg"
                  >
                    {/* ゲーム名 */}
                    <span className={`text-secondary-foreground font-semibold text-center leading-tight truncate w-full ${
                      game.name.length > 12 ? 'text-xs' : 'text-sm'
                    }`}>
                      {game.name}
                    </span>
                    
                    {/* ゲーム略称 */}
                    <span className="text-secondary-foreground text-xs mt-1 opacity-70 truncate w-full">
                      {game.short}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 開発中のゲーム */}
      {developmentGames.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">開発中</h3>
          <div className="grid grid-cols-2 gap-4">
            {developmentGames.map((game: Game) => {
              return (
                <div key={game.id} className="relative">
                  <button
                    onClick={() => {
                      // 開発中のゲームはクリック無効
                      return;
                    }}
                    className="flex flex-col items-center justify-center rounded-xl p-3 h-20 w-full transition-all duration-200 bg-muted cursor-not-allowed opacity-60"
                    disabled={true}
                  >
                    {/* ゲーム名 */}
                    <span className={`text-secondary-foreground font-semibold text-center leading-tight truncate w-full ${
                      game.name.length > 12 ? 'text-xs' : 'text-sm'
                    }`}>
                      {game.name}
                    </span>
                    
                    {/* ゲーム略称 */}
                    <span className="text-secondary-foreground text-xs mt-1 opacity-70 truncate w-full">
                      {game.short}
                    </span>
                  </button>
                  
                  {/* 開発中オーバーレイ */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-background/30 backdrop-blur-[1px]">
                    <Construction className="h-5 w-5 text-[hsl(var(--state-warning-light))] mb-1" />
                    <span className="text-[hsl(var(--state-warning-light))] text-xs font-medium">開発中</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}