

'use client';

import { useEffect } from 'react';
import { use } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { ALL_GAMES } from '@/lib/constants/masterData';
import SearchHeader from './SearchHeader';
import PartyList from './PartyList';

export default function SearchPage({ params }: { params: Promise<{ title: string }> }) {
  const { title } = use(params);

  useEffect(() => {
    const found = ALL_GAMES.find((g) => g.id === title);
    if (found) {
      useGameStore.getState().setGame(found);
    }
  }, [title]);

  return (
    <main className="flex flex-col gap-4 px-4 py-6">
      <SearchHeader />
      <PartyList gameId={title} />
    </main>
  );
}