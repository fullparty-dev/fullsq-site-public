'use client';

import { useEffect } from 'react';
import { use } from 'react';
import { useSearchParams } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';
import SearchHeader from '@/components/search/SearchHeader';
// import { CenteredContainer } from '@/components/layout/CenteredContainer';

export default function SearchPage({ params }: { params: Promise<{ title: string }> }) {
  const resolvedParams = use(params);
  const { title } = resolvedParams;
  const searchParams = useSearchParams();
  const urlMode = searchParams.get('mode');

  useEffect(() => {
    const found = ALL_GAMES.find((g) => g.id === title);
    if (found) {
      const modes = ALL_GAME_MODES.find((m) => m.gameId === title)?.modes ?? [];
      const state = useGameStore.getState();
      if (state.selectedGame?.id !== found.id || JSON.stringify(state.selectedModes) !== JSON.stringify(modes)) {
        state.setGameAndModes(found, modes);
      }
    }
  }, [title]);

  useEffect(() => {
    if (urlMode) {
      // setModeIdはストア側で存在確認と補正が走る
      useGameStore.getState().setModeId(urlMode);
    }
  }, [urlMode]);

  return (
    <>
      <SearchHeader mode="search" />
      <main className="flex flex-col gap-4 py-6">
        {/* main content here */}
      </main>
    </>
  );
}