'use client';
import { useRouter } from 'next/navigation';
import type { Game } from '@/types/schema';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';
import { Construction } from 'lucide-react';

export default function GameSelectCard({
  onSelect,
  disableNavigation = false,
}: {
  onSelect?: (id: string) => void;
  disableNavigation?: boolean;
}) {
  const router = useRouter();

  // APEX、VALORANT、OW2以外のゲームは開発中
  const isDevelopmentGame = (gameId: string) => !['apex', 'valorant', 'ow2'].includes(gameId);

  return (
    <div className="grid grid-cols-2 gap-4">
      {ALL_GAMES.map((game: Game) => {
        const isDev = isDevelopmentGame(game.id);
        
        return (
          <div key={game.id} className="relative">
            <button
              onClick={async () => {
                // 開発中のゲームはクリック無効
                if (isDev) return;
                
                // まず onSelect コールバックを実行
                if (onSelect) {
                  onSelect(game.id);
                }
                
                // ストア更新は任意（必須ではない）
                try {
                  const { useGameStore } = await import('@/store/useGameStore');
                  const modes = ALL_GAME_MODES.find((m) => m.gameId === game.id)?.modes ?? [];
                  useGameStore.getState().setGameAndModes(game, modes);
                } catch {
                  // ストア更新エラーは無視
                }
                
                if (!disableNavigation) {
                  router.push(`/search/${game.id}`);
                }
              }}
              className={`flex flex-col items-center justify-center rounded-xl p-4 transition ${
                isDev 
                  ? 'bg-muted cursor-not-allowed opacity-60' 
                  : 'bg-card hover:scale-105 hover:bg-accent'
              }`}
              disabled={isDev}
            >
              <span className="text-foreground text-base font-semibold text-center">{game.name}</span>
            </button>
            
            {/* 開発中オーバーレイ */}
            {isDev && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-background/30 backdrop-blur-[1px]">
                        <Construction className="h-6 w-6 text-[hsl(var(--state-warning-light))] mb-1" />
<span className="text-[hsl(var(--state-warning-light))] text-xs font-medium">開発中</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}