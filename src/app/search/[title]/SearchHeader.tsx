'use client';

import { useGameStore } from '@/store/useGameStore';
import type { Game, GameMode } from '@/types/schema';

export default function SearchHeader() {
  const game: Game | null = useGameStore((state) => state.selectedGame);
  const selectedModes: GameMode['modes'] = useGameStore((state) => state.selectedModes);

  return (
    <div className="mb-4">
      {game && (
        <p className="text-sm text-gray-300 mb-1">
          選択中のゲーム: {game.name}
          {selectedModes.length > 0 && (
            <>: {selectedModes.map((mode: GameMode['modes'][number]) => mode.name).join(', ')}</>
          )}
        </p>
      )}
      <h1 className="text-2xl font-bold text-white">
        募集中のパーティ一覧
      </h1>
    </div>
  );
}