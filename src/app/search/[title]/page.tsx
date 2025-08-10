'use client';

import { useEffect } from 'react';
import { use } from 'react';
import { useSearchParams } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';
import SearchHeader from '@/components/search/SearchHeader';
import PartyList from '@/components/search/PartyList';
import { mockParties, mockUsers } from '@/lib/mockData';

export default function SearchPage({ params }: { params: Promise<{ title: string }> }) {
  const resolvedParams = use(params);
  const { title } = resolvedParams;
  const searchParams = useSearchParams();
  const urlMode = searchParams.get('mode');

  // パーティ参加ハンドラー
  const handleJoinParty = (partyId: string) => {
    console.log('参加するパーティ:', partyId);
    // TODO: 実際のAPI呼び出しを実装
    alert(`パーティ ${partyId} に参加しました！`);
  };

  useEffect(() => {
    const found = ALL_GAMES.find((g) => g.id === title);
    if (found) {
      const modes = ALL_GAME_MODES.find((m) => m.gameId === title)?.modes ?? [];
      const state = useGameStore.getState();
      if (state.selectedGame?.id !== found.id || JSON.stringify(state.selectedModes) !== JSON.stringify(modes)) {
        state.setGameAndModes(found, modes);
      }
    }
  }, [title]);

  useEffect(() => {
    if (urlMode) {
      // setModeIdはストア側で存在確認と補正が走る
      useGameStore.getState().setModeId(urlMode);
    }
  }, [urlMode]);

  // 現在のゲームとモードに応じてパーティをフィルタリング
  const filteredParties = mockParties.filter(party => {
    // ゲームタイトルでフィルタリング
    if (party.gameTitle !== title) return false;
    
    // モードでフィルタリング（URLパラメータがある場合）
    if (urlMode) {
      // モードIDとパーティタイプのマッピング
      const modeTypeMapping: { [key: string]: string } = {
        'casual': 'CASUAL',
        'rank': 'RANK',
        'other': 'OTHER'
      };
      
      const expectedType = modeTypeMapping[urlMode];
      if (expectedType && party.type !== expectedType) return false;
    }
    
    return true;
  });

  return (
    <>
      <SearchHeader mode="search" />
      <div className="flex justify-center py-6 pt-32">
        <div className="w-full max-w-2xl px-4">
          <PartyList
            parties={filteredParties}
            users={mockUsers}
            currentUserId="user1" // モック用
            gameId={title}
            onJoin={handleJoinParty}
            className="space-y-2"
          />
        </div>
      </div>
    </>
  );
}