'use client';

import React from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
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
  onJoin?: (party: Party) => void;
  onLeave?: (partyId: string) => void;
  className?: string;
  isJoining?: boolean;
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
  className = '',
  isJoining = false
}: PartyListProps) {
  const toast = useToast();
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
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>パーティを読み込み中...</span>
        </div>
      </div>
    );
  }

  if (error) {
    toast.error('パーティの読み込みに失敗しました', error);
    return (
      <div className={`text-center py-12 ${className}`}>
        <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-foreground">パーティの読み込みに失敗しました</p>
        <p className="text-sm text-muted-foreground mt-2">
          しばらく時間をおいてから再度お試しください
        </p>
      </div>
    );
  }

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
        <PartyCardComponent
          key={party.id}
          party={party}
          users={users}
          currentUserId={currentUserId}
          onJoin={() => onJoin?.(party)}
          onLeave={onLeave}
          showJoinButton={true}
          isJoining={isJoining}
        />
      ))}
    </div>
  );
}
