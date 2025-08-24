'use client';

import { useEffect, useState, useCallback } from 'react';
import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

import { useGameStore } from '@/store/useGameStore';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import { ALL_GAMES, ALL_GAME_MODES, GAME_RANK_INFO } from '@/lib/constants/masterData';
import SearchHeader from '@/components/search/SearchHeader';
import PartyList from '@/components/search/PartyList';
import { ApexFilterState } from '@/components/game/apex/Filter';
import { CreatePartyButton } from '@/components/ui/floating-action-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import PartyCard from '@/components/game/common/PartyCard';
import PartyCardApex from '@/components/game/apex/PartyCard';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/ui/pull-to-refresh-indicator';

import type { Party } from '@/types/schema';

export default function SearchPage({ params }: { params: Promise<{ title: string }> }) {
  const resolvedParams = use(params);
  const { title } = resolvedParams;
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlMode = searchParams.get('mode');
  const urlStartTime = searchParams.get('start') || 'now';
  const { isAuthenticated, user } = useAuth();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isJoinConfirmDialogOpen, setIsJoinConfirmDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [startTimeFilter, setStartTimeFilter] = useState(urlStartTime);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  // パーティデータを再取得する関数
  const refetchParties = useCallback(async (fromPullRefresh = false) => {
    try {
      // プルツーリフレッシュ時はローディング状態にしない
      if (!fromPullRefresh) {
        setLoading(true);
      }
      setError(null);
      
      const params = new URLSearchParams();
      params.set('gameTitle', title);
      if (urlMode) {
        params.set('mode', urlMode);
      }
      params.set('limit', '50');
      
      const response = await fetch(`/api/parties?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setParties(data.parties);
      
    } catch (err) {
      console.error('パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
    } finally {
      // プルツーリフレッシュ時はローディング状態にしない
      if (!fromPullRefresh) {
        setLoading(false);
      }
    }
  }, [title, urlMode]);

  // プルツーリフレッシュの設定
  const pullToRefresh = usePullToRefresh({
    onRefresh: async () => {
      await refetchParties(true);
    },
    enabled: true // モバイルでのみ有効化したい場合は条件を追加
  });

  
  // URLパラメータが変更された場合に状態を更新
  useEffect(() => {
    setStartTimeFilter(urlStartTime);
  }, [urlStartTime]);
  
  // フィルター状態管理
  const [filters, setFilters] = useState<ApexFilterState>({
    rankRange: [0, 7], // 全ランク選択 (Rookie to Predator)
    devices: ['PC', 'PS', 'XBOX', 'SWITCH'],
    vcTool: ['DISCORD', 'IN_GAME', 'PS_PARTY', 'SWITCH', 'NONE'],
    styleTags: ['killmove', 'antimove', 'hide', 'enjoy'],
    ageGroup: ['10s', '20s', '30s', 'any'],
    requireFull: []
  });

  // パーティ参加確認ハンドラー
  const handleJoinPartyClick = (party: Party) => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }
    
    setSelectedParty(party);
    setIsJoinConfirmDialogOpen(true);
  };

  // パーティ参加実行ハンドラー
  const handleJoinPartyConfirm = async () => {
    if (!selectedParty) return;

    try {
      const response = await fetch(`/api/party/${selectedParty.id}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティの参加に失敗しました');
      }

      // 成功時の処理
      toast.success('パーティに参加しました！');
      
      // モーダルを閉じる
      setIsJoinConfirmDialogOpen(false);
      setSelectedParty(null);

      // /homeに遷移
      router.push('/home');

    } catch (error) {
      console.error('パーティ参加エラー:', error);
      
      // エラーメッセージを表示
      toast.error('パーティの参加に失敗しました', error instanceof Error ? error.message : undefined);
      
      // パーティが見つからない場合や削除・解散された場合は、パーティ一覧を更新
      if (error instanceof Error && (
        error.message.includes('パーティが見つかりません') ||
        error.message.includes('参加を受け付けていません')
      )) {
        // パーティ一覧を再取得
        await refetchParties();
      }
      
      // エラー時もモーダルを閉じる
      setIsJoinConfirmDialogOpen(false);
      setSelectedParty(null);
    }
  };

  // パーティ作成ハンドラー（最適化版）
  const handleCreateParty = async () => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }
    
    // 参加中パーティのチェック
    try {
      const response = await fetch('/api/parties?limit=100');
      
      if (!response.ok) {
        throw new Error('パーティ情報の取得に失敗しました');
      }

      const data = await response.json();
      
      // ログイン中のユーザーIDが含まれるパーティをチェック（leftAtがnullまたはundefinedのメンバーのみ）
      const participatingParties = data.parties.filter((party: Party) => {
        if (!user?.id) return false;
        return party.members && party.members.some((member: { user?: { id: string }; id?: string; leftAt?: string | null }) => {
          // APIレスポンスの構造に合わせて型チェック
          if ('user' in member && member.user) {
            // PartyMember型の場合
            return member.user.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          } else if ('id' in member) {
            // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
            return member.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          }
          return false;
        });
      });

      if (participatingParties.length > 0) {
        const partyCount = participatingParties.length;
        toast.warning(`既に${partyCount}つのパーティに参加中です`, '新しいパーティを作成する前に、既存のパーティから退出してください。');
        return;
      }

      // パーティ作成中のチェック（ホストとして作成中のパーティ）
      const hostingParties = data.parties.filter((party: Party) => {
        return party.hostId === user?.id && party.status !== 'ended';
      });

      if (hostingParties.length > 0) {
        const partyCount = hostingParties.length;
        toast.warning(`既に${partyCount}つのパーティを作成中です`, '新しいパーティを作成する前に、既存のパーティを終了してください。');
        return;
      }

    } catch (error) {
      console.error('参加中パーティチェックエラー:', error);
      toast.error('参加中パーティの確認に失敗しました', 'しばらく時間をおいてから再度お試しください。');
      return;
    }
    
    // シンプルに遷移（状態設定は投稿ページで行う）
    const params = new URLSearchParams();
    if (urlMode) params.set('mode', urlMode);
    if (urlStartTime) params.set('start', urlStartTime);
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

  const handleGameChange = (newGameId: string) => {
    // 新しいゲームIDの検索ページにリダイレクト
    router.push(`/search/${newGameId}`);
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

  // パーティデータを取得
  useEffect(() => {
    refetchParties();
  }, [refetchParties]);

  // 現在のゲームとモードに応じてパーティをフィルタリング
  const filteredParties = parties.filter(party => {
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
        const apexRanks = GAME_RANK_INFO.find(game => game.gameId === "apex")?.ranks.map(rank => rank.id) || [];
        const rankIndex = apexRanks.indexOf(rank);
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
    if (filters.styleTags.length > 0 && party.styleTags && party.styleTags.length > 0 && !filters.styleTags.includes(party.styleTags[0])) {
      return false;
    }
    
    // 年齢スタンスフィルター
    if (filters.ageGroup.length > 0 && party.ageGroup && !filters.ageGroup.includes(party.ageGroup)) {
      return false;
    }
    
    // 成立条件フィルター
    if (filters.requireFull.length > 0 && !filters.requireFull.includes(party.requireFull)) {
      return false;
    }
    
    // 開始時刻フィルターは削除 - ソート処理で優先度を決める
    
    // 特定時刻選択時の24時間制限フィルター
    if (startTimeFilter !== 'now') {
      const [hours, minutes] = startTimeFilter.split(':').map(Number);
      const today = new Date();
      const todayFilterTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes);
      const tomorrowFilterTime = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, hours, minutes);
      const limit24h = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const partyTime = new Date(party.startAt);
      
      // 基準時刻を決定（今日の選択時刻が未来なら今日、過去なら明日）
      const baseFilterTime = todayFilterTime.getTime() > Date.now() ? todayFilterTime : tomorrowFilterTime;
      
      // 選択時刻以降かつ24時間以内のパーティのみ表示
      if (partyTime.getTime() < baseFilterTime.getTime() || partyTime.getTime() > limit24h.getTime()) {
        return false;
      }
    }
    
    return true;
  }).sort((a, b) => {
    // 開始時刻に基づくソート処理
    const now = new Date();
    const aTime = new Date(a.startAt);
    const bTime = new Date(b.startAt);
    
    // startTimeFilterが'now'の場合の処理
    if (startTimeFilter === 'now') {
      // 現在時刻との差分を計算（ミリ秒）
      const aDiff = aTime.getTime() - now.getTime();
      const bDiff = bTime.getTime() - now.getTime();
      
      // 今すぐ（現在時刻から±5分以内）を最優先
      const nowThreshold = 5 * 60 * 1000; // 5分
      const aIsNow = Math.abs(aDiff) <= nowThreshold;
      const bIsNow = Math.abs(bDiff) <= nowThreshold;
      
      if (aIsNow && !bIsNow) return -1;
      if (!aIsNow && bIsNow) return 1;
      if (aIsNow && bIsNow) return aDiff - bDiff; // 両方とも"今すぐ"の場合は時刻順
      
      // "今すぐ"以外は開始時刻が近い順（未来の時刻のみ）
      return aDiff - bDiff;
    } else {
      // 特定時刻が選択された場合の処理
      const [hours, minutes] = startTimeFilter.split(':').map(Number);
      const today = new Date();
      
      // 今日と明日の選択時刻を生成
      const todayFilterTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes);
      const tomorrowFilterTime = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, hours, minutes);
      

      
      // 各パーティが選択時刻と完全一致するかどうかを判定（今日または明日）
      const aIsExactTime = aTime.getTime() === todayFilterTime.getTime() || aTime.getTime() === tomorrowFilterTime.getTime();
      const bIsExactTime = bTime.getTime() === todayFilterTime.getTime() || bTime.getTime() === tomorrowFilterTime.getTime();
      
      // 選択時刻と完全一致するパーティを最優先
      if (aIsExactTime && !bIsExactTime) return -1;
      if (!aIsExactTime && bIsExactTime) return 1;
      
      // 両方とも選択時刻の場合は、より近い日付（今日 > 明日）、同じ日付なら作成順
      if (aIsExactTime && bIsExactTime) {
        const aIsToday = aTime.getTime() === todayFilterTime.getTime();
        const bIsToday = bTime.getTime() === todayFilterTime.getTime();
        
        if (aIsToday && !bIsToday) return -1; // 今日を優先
        if (!aIsToday && bIsToday) return 1;
        
        // 同じ日付の場合は作成順
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      
      // 選択時刻と一致しない場合は、時刻順に並べる（フィルタリングで条件は満たされている）
      return aTime.getTime() - bTime.getTime();
    }
  });

  return (
    <div
      onTouchStart={pullToRefresh.onTouchStart}
      onTouchMove={pullToRefresh.onTouchMove}
      onTouchEnd={pullToRefresh.onTouchEnd}
      className="min-h-screen bg-background"
      style={{ 
        touchAction: 'pan-y',
        overscrollBehavior: 'contain'
      }}
    >

      
      <SearchHeader 
        filters={filters}
        onFiltersChange={setFilters}
        defaultStart={urlStartTime}
        onChange={({ start }) => setStartTimeFilter(start)}
        gameId={title}
        modeId={urlMode}
        onGameChange={handleGameChange}
      />
      <div 
        className="flex justify-center pb-1 transition-transform duration-300 ease-out relative"
        style={{
          transform: `translateY(${Math.max(0, pullToRefresh.pullDistance * 0.3)}px)`,
          paddingTop: `${Math.max(24, 24 + pullToRefresh.pullDistance * 0.3)}px`
        }}
      >
        <PullToRefreshIndicator
          isVisible={pullToRefresh.shouldShowIndicator}
          isRefreshing={pullToRefresh.isRefreshing}
          progress={pullToRefresh.progress}
          pullDistance={pullToRefresh.pullDistance}
        />
        <div className="w-full max-w-2xl px-2 pt-20">
          <div className="flex justify-center">
            {loading && (
              <div className="text-muted-foreground py-8">パーティを読み込み中...</div>
            )}
            {error && (
              <div className="text-destructive py-8">エラー: {error}</div>
            )}
            {!loading && !error && (
              <PartyList
                parties={filteredParties}
                users={[]}
                currentUserId={user?.id}
                gameId={title}
                onJoin={handleJoinPartyClick}
                className="space-y-2 w-full max-w-md"
              />
            )}
          </div>
        </div>
      </div>

      <CreatePartyButton onClick={handleCreateParty} />

      <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            アカウントが必要です
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            パーティを投稿するには、アカウントにログインする必要があります。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLoginClick}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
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

      {/* 参加確認モーダル */}
      <Dialog open={isJoinConfirmDialogOpen} onOpenChange={setIsJoinConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            このパーティに参加しますか？
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            参加すると、パーティの詳細画面に移動します。
          </DialogDescription>
          
          {/* パーティカード表示 */}
          {selectedParty && (
            <div className="mb-6 -mx-2">
              {title === 'apex' ? (
                <PartyCardApex
                  party={selectedParty}
                  currentUserId={user?.id}
                  showJoinButton={false}
                  className="w-full"
                />
              ) : (
                <PartyCard
                  party={selectedParty}
                  currentUserId={user?.id}
                  showJoinButton={false}
                  className="w-full"
                />
              )}
            </div>
          )}
          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleJoinPartyConfirm}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              参加する
            </Button>
            <Button 
              onClick={() => {
                setIsJoinConfirmDialogOpen(false);
                setSelectedParty(null);
              }}
              variant="outline"
              className="w-full"
            >
              キャンセル
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}