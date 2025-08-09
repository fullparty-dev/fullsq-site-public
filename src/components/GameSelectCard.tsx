'use client';

// import Image from 'next/image';
import { useGameStore } from '@/store/useGameStore';
import { useRouter } from 'next/navigation';
import type { Game } from '@/types/schema';
import { ALL_GAMES } from '@/lib/constants/masterData';

export default function GameSelectCard({
  onSelect,
}: {
  onSelect?: (id: string) => void;
}) {
  const router = useRouter();
  return (
    <div className="grid grid-cols-2 gap-4">
      {ALL_GAMES.map((game: Game) => (
        <button
          key={game.id}
          onClick={() => {
            console.log('clicked', game.id);
            useGameStore.getState().setGame(game);
            if (onSelect) {
              onSelect(game.id);
            }
            router.push(`/search/${game.id}`);
          }}
          className={`flex flex-col items-center justify-center rounded-xl p-4 bg-gray-700 hover:scale-105 transition`}
        >
          <span className="text-white text-base font-semibold text-center">{game.name}</span>
        </button>
      ))}
    </div>
  );
}