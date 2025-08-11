'use client';
import { useGameStore } from '@/store/useGameStore';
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
          onClick={() => {
            const modes = ALL_GAME_MODES.find((m) => m.gameId === game.id)?.modes ?? [];
            useGameStore.getState().setGameAndModes(game, modes);
            if (onSelect) {
              onSelect(game.id);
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