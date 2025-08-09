'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import GameSelectCard from '@/components/GameSelectCard';
import type { Game } from '@/types/schema';

// zustand persist helpers (typed, no any)
type PersistHelpers = {
  hasHydrated: () => boolean;
  onFinishHydration: (cb: () => void) => () => void;
};

type StoreWithPersist = typeof useGameStore & { persist?: PersistHelpers };
const storeWithPersist = useGameStore as StoreWithPersist;

export default function SearchIndexPage() {
  const router = useRouter();
  const selectedGame = useGameStore((s) => s.selectedGame) as Game | null;
  const modeId = useGameStore((s) => s.selectedModeId);

  // zustand persist の復元完了待ち
  const [hydrated, setHydrated] = useState<boolean>(
    storeWithPersist.persist?.hasHydrated?.() ?? false
  );
  useEffect(() => {
    const unsub = storeWithPersist.persist?.onFinishHydration?.(() => setHydrated(true));
    if (storeWithPersist.persist?.hasHydrated?.()) setHydrated(true);
    return () => { if (unsub) unsub(); };
  }, []);

  // 復元後、最後に見たゲームがあれば自動遷移
  useEffect(() => {
    if (!hydrated) return;
    if (selectedGame) {
      const title = selectedGame.id as string; // route paramはID運用
      const qs = modeId ? `?mode=${encodeURIComponent(modeId)}` : '';
      router.replace(`/search/${encodeURIComponent(title)}${qs}`);
    }
  }, [hydrated, selectedGame, modeId, router]);

  // ゲーム未選択時は選ばせてから遷移
  const handleSelect = (id: string) => {
    const qs = modeId ? `?mode=${encodeURIComponent(modeId)}` : '';
    router.push(`/search/${encodeURIComponent(id)}${qs}`);
  };

  if (!hydrated) return null;        // 復元待ち中は何も描画しない
  if (selectedGame) return null;     // 自動遷移させるので描画しない

  return (
    <div className="px-4 py-6">
      <h1 className="text-white font-bold mb-4">ゲームを選んで検索</h1>
      <GameSelectCard onSelect={handleSelect} />
    </div>
  );
}