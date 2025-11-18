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
    <div className="px-4 py-10 sm:py-16 flex justify-center">
      <div className="w-full max-w-3xl">
        <div className="rounded-2xl border border-border/80 bg-card/80 backdrop-blur-sm shadow-2xl px-5 py-6 sm:px-8 sm:py-8">
          <div className="space-y-2 mb-6 text-center">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Step 1</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">ゲームを選んで検索</h1>
            <p className="text-sm text-muted-foreground">
              まずはプレイしたいゲームを選択してください。次の画面でモードや条件を絞り込めます。
            </p>
          </div>
          <GameSelectCard onSelect={handleSelect} />
        </div>
      </div>
    </div>
  );
}