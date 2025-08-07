import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Game } from '@/types/schema';

type GameStore = {
  selectedGame: Game | null;
  setGame: (game: Game) => void;
  clearGame: () => void;
};

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      selectedGame: null,
      setGame: (game) => set({ selectedGame: game }),
      clearGame: () => set({ selectedGame: null }),
    }),
    {
      name: 'game-storage',
    }
  )
);