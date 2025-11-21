import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import type { Game } from '@/lib/masterData/types';

type GameStore = {
  selectedGame: Game | null;
  selectedModes: { id: string; name: string }[]; // idはmodeId（"ranked", "casual"など）
  selectedModeId: string | null; // modeId（"ranked", "casual"など）
  currentPage: 'search' | 'post' | null;
  setGame: (game: Game) => void; // game変更時はモード初期化
  setModes: (modes: { id: string; name: string }[]) => void; // idはmodeIdである必要がある
  setModeId: (id: string | null) => void; // idはmodeId
  setGameAndModes: (game: Game, modes: { id: string; name: string }[]) => void; // modes[].idはmodeIdである必要がある
  setCurrentPage: (page: 'search' | 'post' | null) => void;
  clearGame: () => void;
};

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      selectedGame: null,
      selectedModes: [],
      selectedModeId: null,
      currentPage: null,
      setGame: (game) =>
        set((state) => {
          const sameGame = state.selectedGame?.id === game.id;
          return sameGame
            ? { selectedGame: game }
            : { selectedGame: game, selectedModes: [], selectedModeId: null };
        }),
      setModes: (modes) =>
        set((state) => {
          const validIds = modes.map((m) => m.id);
          const nextId = state.selectedModeId && validIds.includes(state.selectedModeId)
            ? state.selectedModeId
            : (modes[0]?.id ?? null);
          return { selectedModes: modes, selectedModeId: nextId };
        }),
      setModeId: (id) =>
        set((state) => {
          if (id === null) return { selectedModeId: null };
          const exists = state.selectedModes.some((m) => m.id === id);
          return { selectedModeId: exists ? id : (state.selectedModes[0]?.id ?? null) };
        }),
      setGameAndModes: (game, modes) =>
        set((state) => {
          const sameGame = state.selectedGame?.id === game.id;
          const validIds = modes.map((m) => m.id);
          const keepCurrent = sameGame && state.selectedModeId && validIds.includes(state.selectedModeId);
          const nextId = keepCurrent ? state.selectedModeId : (modes[0]?.id ?? null);
          return { selectedGame: game, selectedModes: modes, selectedModeId: nextId };
        }),
      setCurrentPage: (page) => set({ currentPage: page }),
      clearGame: () => set({ selectedGame: null, selectedModes: [], selectedModeId: null }),
    }),
    {
      name: 'game-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        selectedGame: s.selectedGame,
        selectedModes: s.selectedModes,
        selectedModeId: s.selectedModeId,
        currentPage: s.currentPage,
      }),
    }
  )
);
