'use client';

import React from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import PartyCard from '@/components/game/common/PartyCard';
import PartyCardApex from '@/components/game/apex/PartyCard';
import type { Party, User } from '@/types/schema';

type PartyListProps = {
  parties: Party[];
  users?: User[];
  currentUserId?: string;
  gameId?: string;
  isLoading?: boolean;
  error?: string | null;
  onJoin?: (partyId: string) => void;
  onLeave?: (partyId: string) => void;
  className?: string;
};

export default function PartyList({
  parties,
  users = [],
  currentUserId,
  gameId,
  isLoading = false,
  error = null,
  onJoin,
  onLeave,
  className = ''
}: PartyListProps) {
  // ゲームに応じたパーティカードコンポーネントを取得
  const getPartyCardComponent = (gameId?: string) => {
    switch (gameId) {
      case 'apex':
        return PartyCardApex;
      // 他のゲーム用のカードコンポーネントを追加
      // case 'valorant':
      //   return PartyCardValorant;
      // case 'ow2':
      //   return PartyCardOW2;
      default:
        return PartyCard;
    }
  };

  const PartyCardComponent = getPartyCardComponent(gameId);

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>パーティを読み込み中...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className={className}>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          パーティの読み込みに失敗しました: {error}
        </AlertDescription>
      </Alert>
    );
  }

  if (parties.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">現在募集中のパーティはありません</p>
        <p className="text-sm text-gray-500 mt-2">
          新しいパーティを作成してみましょう！
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-1 ${className}`}>
      {parties.map((party) => (
        <PartyCardComponent
          key={party.id}
          party={party}
          users={users}
          currentUserId={currentUserId}
          onJoin={onJoin}
          onLeave={onLeave}
          showJoinButton={true}
        />
      ))}
    </div>
  );
}
