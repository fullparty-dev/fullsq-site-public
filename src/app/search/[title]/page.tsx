'use client';

import { useEffect, useState } from 'react';
import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { useAuth } from '@/hooks/useAuth';
import { ALL_GAMES, ALL_GAME_MODES, APEX_RANK_TIERS } from '@/lib/constants/masterData';
import SearchHeader from '@/components/search/SearchHeader';
import PartyList from '@/components/search/PartyList';
import { mockParties, mockUsers } from '@/lib/mockData';
import { ApexFilterState } from '@/components/game/apex/Filter';
import { FloatingActionButton } from '@/components/ui/floating-action-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function SearchPage({ params }: { params: Promise<{ title: string }> }) {
  const resolvedParams = use(params);
  const { title } = resolvedParams;
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlMode = searchParams.get('mode');
  const { isAuthenticated, isInitialized } = useAuth();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [startTimeFilter, setStartTimeFilter] = useState('now');
  
  // フィルター状態管理
  const [filters, setFilters] = useState<ApexFilterState>({
    rankRange: [0, 7], // 全ランク選択 (Rookie to Predator)
    devices: ['PC', 'PS', 'XBOX', 'SWITCH'],
    vcTool: ['DISCORD', 'IN_GAME', 'PS_PARTY', 'SWITCH', 'NONE'],
    playStyle: ['killmove', 'antimove', 'hide', 'enjoy'],
    ageStance: ['10s', '20s', '30s', 'any'],
    requireFull: [true, false]
  });

  // パーティ参加ハンドラー
  const handleJoinParty = (partyId: string) => {
    console.log('参加するパーティ:', partyId);
    // TODO: 実際のAPI呼び出しを実装
    alert(`パーティ ${partyId} に参加しました！`);
  };

  // パーティ作成ハンドラー
  const handleCreateParty = () => {
    // 認証状態が初期化されるまで待つ
    if (!isInitialized) {
      return;
    }
    
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }
    
    const params = new URLSearchParams();
    if (urlMode) params.set('mode', urlMode);
    const queryString = params.toString();
    router.push(`/post/${title}${queryString ? `?${queryString}` : ''}`);
  };

  const handleLoginClick = () => {
    setIsAuthDialogOpen(false);
    router.push('/auth/login');
  };

  const handleSignupClick = () => {
    setIsAuthDialogOpen(false);
    router.push('/auth/register');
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
    
    // フィルター適用
    // ランク範囲フィルター
    if (party.rankRange && party.rankRange.length > 0) {
      const hasMatchingRank = party.rankRange.some(rank => {
        const rankIndex = APEX_RANK_TIERS.indexOf(rank);
        return rankIndex >= filters.rankRange[0] && rankIndex <= filters.rankRange[1];
      });
      if (!hasMatchingRank) return false;
    }
    
    // デバイスフィルター
    if (filters.devices.length > 0 && party.acceptedDevices) {
      const hasMatchingDevice = filters.devices.some(device => 
        party.acceptedDevices!.some(partyDevice => 
          partyDevice.toLowerCase() === device.toLowerCase()
        )
      );
      if (!hasMatchingDevice) return false;
    }
    
    // VCツールフィルター
    if (filters.vcTool.length > 0 && party.vcTool && !filters.vcTool.includes(party.vcTool)) {
      return false;
    }
    
    // プレイスタイルフィルター
    if (filters.playStyle.length > 0 && party.playStyle && !filters.playStyle.includes(party.playStyle)) {
      return false;
    }
    
    // 年齢スタンスフィルター
    if (filters.ageStance.length > 0 && party.ageStance && !filters.ageStance.includes(party.ageStance)) {
      return false;
    }
    
    // 成立条件フィルター
    if (filters.requireFull.length > 0 && !filters.requireFull.includes(party.requireFull)) {
      return false;
    }
    
    // 開始時刻フィルター
    if (startTimeFilter !== 'now') {
      const filterTime = new Date(startTimeFilter);
      const partyTime = new Date(party.startAt);
      
      // フィルター時刻と±7.5分の範囲内かチェック
      const timeDiff = Math.abs(partyTime.getTime() - filterTime.getTime());
      const maxDiff = 7.5 * 60 * 1000; // 7.5分をミリ秒に変換
      
      if (timeDiff > maxDiff) {
        return false;
      }
    }
    
    return true;
  });

  return (
    <>
      <SearchHeader 
        filters={filters}
        onFiltersChange={setFilters}
        defaultStart={startTimeFilter}
        onChange={({ start }) => setStartTimeFilter(start)}
      />
      <div className="flex justify-center pt-24 pb-1">
        <div className="w-full max-w-2xl px-4">
          <div className="flex justify-center">
            <PartyList
              parties={filteredParties}
              users={mockUsers}
              currentUserId="user1" // モック用
              gameId={title}
              onJoin={handleJoinParty}
              className="space-y-2 w-full max-w-md"
            />
          </div>
        </div>
      </div>

              <FloatingActionButton 
          onClick={handleCreateParty} 
          className={!isInitialized ? 'opacity-50 pointer-events-none' : ''}
        />

      <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            アカウントが必要です
          </DialogTitle>
          <DialogDescription className="text-center text-gray-600 mb-6">
            パーティを投稿するには、アカウントにログインする必要があります。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLoginClick}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              ログイン
            </Button>
            <Button 
              onClick={handleSignupClick}
              variant="outline"
              className="w-full"
            >
              新規登録
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}