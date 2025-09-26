'use client';
import { useRouter } from 'next/navigation';
import type { Game } from '@/types/schema';
import { useMasterData } from '@/hooks/useMasterData';
import { Construction } from 'lucide-react';

export default function GameSelectCard({
  onSelect,
  disableNavigation = false,
}: {
  onSelect?: (id: string) => void;
  disableNavigation?: boolean;
}) {
  const router = useRouter();
  const { data: masterData, loading: masterDataLoading } = useMasterData();

  // APEX、VALORANT、OW2以外のゲームは開発中
  const isDevelopmentGame = (gameId: string) => !['apex', 'valorant', 'ow2'].includes(gameId);

  if (masterDataLoading) {
    return (
      <div className="grid grid-cols-2 gap-4">
        <div className="animate-pulse bg-muted rounded-lg h-24"></div>
        <div className="animate-pulse bg-muted rounded-lg h-24"></div>
        <div className="animate-pulse bg-muted rounded-lg h-24"></div>
        <div className="animate-pulse bg-muted rounded-lg h-24"></div>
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
    <div className="grid grid-cols-2 gap-4">
      {masterData.games.map((game: Game) => {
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
                  const modes = masterData?.gameModes.find((m) => m.gameId === game.id)?.modes ?? [];
                  useGameStore.getState().setGameAndModes(game, modes);
                } catch {
                  // ストア更新エラーは無視
                }
                
                if (!disableNavigation) {
                  router.push(`/search/${game.id}`);
                }
              }}
              className={`flex flex-col items-center justify-center rounded-xl p-3 h-20 w-full transition-all duration-200 ${
                isDev 
                  ? 'bg-muted cursor-not-allowed opacity-60' 
                  : 'bg-secondary hover:scale-105 hover:bg-accent hover:shadow-lg'
              }`}
              disabled={isDev}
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
            {isDev && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-background/30 backdrop-blur-[1px]">
                <Construction className="h-5 w-5 text-[hsl(var(--state-warning-light))] mb-1" />
                <span className="text-[hsl(var(--state-warning-light))] text-xs font-medium">開発中</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}