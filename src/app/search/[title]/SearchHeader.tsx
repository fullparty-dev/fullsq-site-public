'use client';

import { useGameStore } from '@/store/useGameStore';
import type { Game } from '@/types/schema';

export default function SearchHeader() {
  const game: Game | null = useGameStore((state) => state.selectedGame);

  return (
    <div className="mb-4">
      {game && (
        <p className="text-sm text-gray-300 mb-1">
          選択中のゲーム: {game.name}
        </p>
      )}
      <h1 className="text-2xl font-bold text-white">
        募集中のパーティ一覧
      </h1>
    </div>
  );
}