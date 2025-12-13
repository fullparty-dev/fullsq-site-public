'use client';

import React from 'react';

import GameSelectCard from '@/components/GameSelectCard';

interface GameSelectionScreenProps {
  title: string;
  description: string;
  onSelect: (gameId: string) => void;
}

export default function GameSelectionScreen({
  title,
  description,
  onSelect,
}: GameSelectionScreenProps) {
  return (
    <div className="px-4 py-10 sm:py-16 flex justify-center">
      <div className="w-full max-w-3xl">
        <div className="rounded-2xl border border-border/80 bg-card/80 backdrop-blur-sm shadow-2xl px-5 py-6 sm:px-8 sm:py-8">
          <div className="space-y-2 mb-6 text-center">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Step 1</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <GameSelectCard onSelect={onSelect} />
        </div>
      </div>
    </div>
  );
}







