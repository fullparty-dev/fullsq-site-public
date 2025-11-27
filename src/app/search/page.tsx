'use client';

import { useRouter } from 'next/navigation';
import React from 'react';

import GameSelectionScreen from '@/components/game/GameSelectionScreen';

export default function SearchIndexPage() {
  const router = useRouter();

  // シンプルな選択ハンドラー（ハイドレーション待ち不要）
  const handleSelect = (id: string) => {
    router.push(`/search/${encodeURIComponent(id)}`);
  };

  // 常に即座に表示（ハイドレーション不要）
  return (
    <GameSelectionScreen
      title="ゲームを選んで検索"
      description="まずはプレイしたいゲームを選択してください。次の画面でモードや条件を絞り込めます。"
      onSelect={handleSelect}
    />
  );
}