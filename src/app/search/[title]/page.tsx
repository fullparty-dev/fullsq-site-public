'use client';

import { useEffect, useState, useCallback } from 'react';
import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';

import { useGameStore } from '@/store/useGameStore';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { ALL_GAMES, ALL_GAME_MODES, GAME_RANK_INFO, GAME_PLAY_STYLES, ALL_ROLE_DEFINITIONS } from '@/lib/constants/masterData';
import { Shapes } from 'lucide-react';
import { RoleIcon, ValorantRoleIcon } from '@/components/ui/role-icons';
import SearchHeader from '@/components/search/SearchHeader';
import PartyList from '@/components/search/PartyList';
import { FilterState } from '@/components/game/Filter';
import { CreatePartyButton } from '@/components/ui/create-party-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
// import { AuthRequiredDialog } from '@/components/ui/auth-required-dialog';
// import { PartyLimitDialog } from '@/components/ui/party-limit-dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import PartyCard from '@/components/game/PartyCard';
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
  const { refetch: refetchPartyStatus } = usePartyStatus();
  const [isJoinConfirmDialogOpen, setIsJoinConfirmDialogOpen] = useState(false);
  const [isPartyLimitDialogOpen, setIsPartyLimitDialogOpen] = useState(false);
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [startTimeFilter, setStartTimeFilter] = useState(urlStartTime);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const [isJoining, setIsJoining] = useState(false); // 参加処理中の状態を追加
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]); // 選択されたロール（複数）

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
  
  // ゲームに応じたランク範囲を取得する関数
  const getDefaultRankRange = (gameId: string): [number, number] => {
    const gameRanks = GAME_RANK_INFO.find(game => game.gameId === gameId)?.ranks || [];
    const maxRankIndex = gameRanks.length - 1;
    return [0, maxRankIndex];
  };

  // ゲームに応じたプレイスタイルを取得する関数
  const getDefaultStyleTags = (gameId: string): string[] => {
    const gameStyles = GAME_PLAY_STYLES.find(game => game.gameId === gameId)?.styleTags || [];
    return gameStyles.map(style => style.id);
  };

  // フィルター状態管理
  const [filters, setFilters] = useState<FilterState>({
    rankRange: [0, 7], // 初期値（後で動的に更新）
    devices: ['PC', 'PS', 'XBOX', 'SWITCH'],
    vcTool: ['DISCORD', 'IN_GAME', 'PS_PARTY', 'SWITCH', 'NONE'],
    styleTags: ['killmove', 'antimove', 'hide', 'enjoy'], // 初期値（後で動的に更新）
    ageGroup: ['10s', '20s', '30s', 'any'],
    requireFull: []
  });

  // パーティ参加確認ハンドラー
  const handleJoinPartyClick = async (party: Party) => {
    if (!isAuthenticated) {
      // 認証が必要な場合は認証ダイアログを表示
      setIsAuthDialogOpen(true);
      return;
    }

    // パーティ状況を最新に更新
    const latestPartyStatus = await refetchPartyStatus();
    
    // 最新の状態を直接チェック
    const currentIsParticipating = latestPartyStatus?.isParticipating && latestPartyStatus.party;
    if (currentIsParticipating) {
      setIsPartyLimitDialogOpen(true);
      return;
    }
    
    setSelectedParty(party);
    setSelectedRoles([]); // ロール選択をリセット
    setIsJoinConfirmDialogOpen(true);
  };

  // パーティ参加実行ハンドラー
  const handleJoinPartyConfirm = async () => {
    if (!selectedParty) return;

    // ロールが必須のゲームでロールが選択されていない場合はエラー
    const gameRoles = ALL_ROLE_DEFINITIONS.find(def => def.gameId === title)?.roles || [];
    if (gameRoles.length > 0 && selectedRoles.length === 0) {
      toast.error('希望ロールを最低1つ選択してください');
      return;
    }

    setIsJoining(true); // 参加処理開始

    try {
      const response = await fetch(`/api/party/${selectedParty.id}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        },
        body: JSON.stringify({
          roles: selectedRoles
        })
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
      setSelectedRoles([]); // ロール選択もリセット

      // /homeに遷移
      router.push('/home/participating');

    } catch (error) {
      console.error('パーティ参加エラー:', error);
      
      // エラーメッセージを表示
      toast.error('パーティの参加に失敗しました', error instanceof Error ? error.message : undefined);
      
      // 状態の不整合を防ぐため、パーティ一覧を再取得してフロントエンドの状態を同期
      await refetchParties();
      
      // エラー時もモーダルを閉じる
      setIsJoinConfirmDialogOpen(false);
      setSelectedParty(null);
      setSelectedRoles([]); // ロール選択もリセット
    } finally {
      setIsJoining(false); // 参加処理終了
    }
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
      
      // ゲームが変更された時にフィルターのランク範囲とプレイスタイルを更新
      const newRankRange = getDefaultRankRange(title);
      const newStyleTags = getDefaultStyleTags(title);
      setFilters((prev: FilterState) => ({
        ...prev,
        rankRange: newRankRange,
        styleTags: newStyleTags
      }));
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
      // モードIDとパーティタイプは直接一致（小文字統一）
      if (party.type !== urlMode) return false;
    }
    
    // フィルター適用
    // ランク範囲フィルター
    if (party.rankRange && party.rankRange.length > 0) {
      const hasMatchingRank = party.rankRange.some(rank => {
        const gameRanks = GAME_RANK_INFO.find(game => game.gameId === title)?.ranks.map(rank => rank.id) || [];
        const rankIndex = gameRanks.indexOf(rank);
        return rankIndex >= filters.rankRange[0] && rankIndex <= filters.rankRange[1];
      });
      if (!hasMatchingRank) return false;
    }
    
    // デバイスフィルター
    if (filters.devices.length > 0 && party.acceptedDevices) {
      const hasMatchingDevice = filters.devices.some((device: string) => 
        party.acceptedDevices!.some((partyDevice: string) => 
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
                isJoining={isJoining}
              />
            )}
          </div>
        </div>
      </div>

      <CreatePartyButton gameId={title} />

      <Dialog open={isJoinConfirmDialogOpen} onOpenChange={setIsJoinConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            このパーティに参加しますか？
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
          </DialogDescription>
          
          {/* パーティカード表示 */}
          {selectedParty && (
            <div className="-mx-2">
              <PartyCard
                party={selectedParty}
                currentUserId={user?.id}
                showJoinButton={false}
                className="w-full"
              />
            </div>
          )}
          
          {/* 希望ロール選択 - ロールがあるゲームのみ表示 */}
          {(() => {
            const gameRoles = ALL_ROLE_DEFINITIONS.find(def => def.gameId === title)?.roles || [];
            if (gameRoles.length === 0) return null;
            
            return (
              <div className="mb-6 space-y-3">
                <div className="text-sm font-medium text-center flex items-center justify-center gap-2">
                  <Shapes className="h-4 w-4" />
                  希望ロール <span className="text-[hsl(var(--state-error))]">*</span>
                </div>
                <div className={`grid gap-2 ${
                  gameRoles.length === 1 ? 'grid-cols-1' :
                  gameRoles.length === 2 ? 'grid-cols-2' :
                  gameRoles.length === 3 ? 'grid-cols-3' :
                  'grid-cols-2'
                }`}>
                  {gameRoles
                    .sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
                    .map(role => {
                      const isSelected = selectedRoles.includes(role.id);
                      return (
                        <Badge
                          key={role.id}
                          variant={isSelected ? "filterSelected" : "filter"}
                          className="cursor-pointer px-3 py-2 flex items-center justify-center"
                          onClick={() => {
                            setSelectedRoles(prev => 
                              prev.includes(role.id) 
                                ? prev.filter(r => r !== role.id)
                                : [...prev, role.id]
                            );
                          }}
                        >
                          {role.iconType === 'material' || role.iconType === 'svg' ? (
                            title === 'valorant' ? (
                              <ValorantRoleIcon 
                                roleId={role.id} 
                                size={16}
                                className="mr-1" 
                              />
                            ) : (
                              <RoleIcon 
                                roleId={role.id} 
                                size={16}
                                className="mr-1" 
                              />
                            )
                          ) : (
                            <Image 
                              src={role.iconUrl || ''} 
                              alt={role.name} 
                              width={16}
                              height={16}
                              className="h-4 w-4 mr-1" 
                            />
                          )}
                          <span className="text-sm">{role.name}</span>
                        </Badge>
                      );
                    })}
                </div>
              </div>
            );
          })()}
          
          {/* 区切り線 */}
          <hr className="border-border" />
          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleJoinPartyConfirm}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
              disabled={isJoining} // 参加処理中はボタンを無効化
            >
              {isJoining ? '参加中...' : '参加する'}
            </Button>
            <Button 
              onClick={() => {
                setIsJoinConfirmDialogOpen(false);
                setSelectedParty(null);
                setSelectedRoles([]); // ロール選択もリセット
              }}
              variant="outline"
              className="w-full"
            >
              キャンセル
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 認証ダイアログ */}
      <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            アカウントが必要です
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            パーティに参加するには、アカウントにログインする必要があります。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => {
                setIsAuthDialogOpen(false);
                router.push('/auth/login');
              }}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              ログイン
            </Button>
            <Button 
              onClick={() => {
                setIsAuthDialogOpen(false);
                router.push('/auth/register');
              }}
              variant="outline"
              className="w-full"
            >
              新規登録
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* パーティ参加制限ダイアログ */}
      <Dialog open={isPartyLimitDialogOpen} onOpenChange={setIsPartyLimitDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            パーティ参加制限
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            既に他のパーティに参加しているため、新しいパーティに参加できません。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => {
                router.push('/home/participating');
                setIsPartyLimitDialogOpen(false);
              }}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              現在のパーティを確認
            </Button>
            <Button 
              onClick={() => setIsPartyLimitDialogOpen(false)}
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