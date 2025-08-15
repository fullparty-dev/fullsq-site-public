'use client';
import { useRouter } from 'next/navigation';
import type { Game } from '@/types/schema';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';

export default function GameSelectCard({
  onSelect,
  disableNavigation = false,
}: {
  onSelect?: (id: string) => void;
  disableNavigation?: boolean;
}) {
  const router = useRouter();
  return (
    <div className="grid grid-cols-2 gap-4">
      {ALL_GAMES.map((game: Game) => (
        <button
          key={game.id}
          onClick={async () => {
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
          className={`flex flex-col items-center justify-center rounded-xl p-4 bg-gray-700 hover:scale-105 transition`}
        >
          <span className="text-white text-base font-semibold text-center">{game.name}</span>
        </button>
      ))}
    </div>
  );
}