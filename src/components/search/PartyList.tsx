'use client';

import { AlertCircle } from 'lucide-react';
import React from 'react';

import PartyCard from '@/components/game/PartyCard';
import type { PartyListProps } from '@/types/schema';

// UI固有のPropsを拡張
interface PartyListUIProps extends PartyListProps {
  className?: string;
}

export default function PartyList({
  parties,
  onJoinParty,
  currentUserId,
  className = ''
}: PartyListUIProps) {



  if (parties.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-foreground">現在募集中のパーティはありません</p>
        <p className="text-sm text-muted-foreground mt-2">
          新しいパーティを作成してみましょう！
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-1 ${className}`}>
      {parties.map((party) => (
        <PartyCard
          key={party.id}
          party={party}
          {...(onJoinParty && { onJoinParty })}
          {...(currentUserId && { currentUserId })}
        />
      ))}
    </div>
  );
}
