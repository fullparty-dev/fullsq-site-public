'use client';

import { Loader2, AlertCircle } from 'lucide-react';
import React from 'react';

import PartyCard from '@/components/game/PartyCard';
import { useToast } from '@/components/ui/toast';
import type { PartyListProps } from '@/types/schema';

// UI固有のPropsを拡張
interface PartyListUIProps extends PartyListProps {
  className?: string;
}

export default function PartyList({
  parties,
  users = [],
  currentUserId,
  isLoading = false,
  error = null,
  onJoin,
  className = '',
  isJoining = false
}: PartyListUIProps) {
  const toast = useToast();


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
        <PartyCard
          key={party.id}
          party={party}
          users={users}
          {...(currentUserId ? { currentUserId } : {})}
          onJoin={() => onJoin?.(party)}
          showJoinButton={true}
          isJoining={isJoining}
        />
      ))}
    </div>
  );
}
