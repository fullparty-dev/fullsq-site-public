'use client';

import { useRouter } from 'next/navigation';
import React from 'react';

import GameSelectCard from '@/components/GameSelectCard';



export default function SearchIndexPage() {
  const router = useRouter();

  // シンプルな選択ハンドラー（ハイドレーション待ち不要）
  const handleSelect = (id: string) => {
    router.push(`/search/${encodeURIComponent(id)}`);
  };

  // 常に即座に表示（ハイドレーション不要）
  return (
    <div className="px-4 py-6">
      <h1 className="text-[hsl(var(--ui-white))] font-bold mb-4">ゲームを選んで検索</h1>
      <GameSelectCard onSelect={handleSelect} />
    </div>
  );
}