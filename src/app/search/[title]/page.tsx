'use client';


import { useSearchParams, useRouter } from 'next/navigation';
import { use } from 'react';
import { useEffect, useState, useCallback } from 'react';

import { FilterState } from '@/components/game/Filter';
import PartyCard from '@/components/game/PartyCard';
import GameSelectionScreen from '@/components/game/GameSelectionScreen';
import PartyList from '@/components/search/PartyList';
import SearchHeader from '@/components/search/SearchHeader';
import { CompanionCountSelector } from '@/components/party/CompanionCountSelector';
import { RoleSelectionSection } from '@/components/party/RoleSelectionSection';
import { AuthRequiredDialog } from '@/components/ui/auth-required-dialog';
import { Button } from '@/components/ui/button';
import { CreatePartyButton } from '@/components/ui/create-party-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { PartyLimitDialog } from '@/components/ui/party-limit-dialog';
import { RefreshSpinner } from '@/components/ui/refresh-spinner';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { useGameMasterData } from '@/hooks/useGameMasterData';
import { usePartyStatus } from '@/hooks/usePartyStatus';
import { getParties, joinParty, type PartyWithDetails } from '@/lib/api/parties';
import { getImageUrl } from '@/lib/constants/defaultImages';
import { useGameStore } from '@/store/useGameStore';

export default function SearchPage({ params }: { params: Promise<{ title: string }> }) {
  const resolvedParams = use(params);
  const { title } = resolvedParams;
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlMode = searchParams.get('mode');
  const urlStartTime = searchParams.get('start') || 'now';
  const { isAuthenticated, user, userData } = useAuth();
  const { data: gameMasterData } = useGameMasterData();
  const { refetch: refetchPartyStatus } = usePartyStatus();
  const [isJoinConfirmDialogOpen, setIsJoinConfirmDialogOpen] = useState(false);
  const [isPartyLimitDialogOpen, setIsPartyLimitDialogOpen] = useState(false);
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<PartyWithDetails | null>(null);
  const [startTimeFilter, setStartTimeFilter] = useState(urlStartTime);
  const [parties, setParties] = useState<PartyWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const [isJoining, setIsJoining] = useState(false); // 参加処理中の状態を追加
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]); // 代表者のロール
  const [companionRoles, setCompanionRoles] = useState<Record<number, string[]>>({}); // 仲間のロール { [companionIndex]: string[] }
  const [selectedUserForRole, setSelectedUserForRole] = useState<'representative' | `companion-${number}` | null>('representative'); // 現在ロール選択中のユーザー（初期値は代表者）
  const [isRefreshing, setIsRefreshing] = useState(false); // 手動更新中の状態
  const [onlineUsers, setOnlineUsers] = useState<number | null>(null); // オンライン数
  const [companionCount, setCompanionCount] = useState(0); // 仲間の数

  // オンライン数を取得する関数
  const fetchOnlineUsers = useCallback(async () => {
    try {
      const response = await fetch('/api/stats/online-users');
      const result = await response.json();
      if (result.success) {
        setOnlineUsers(result.data.onlineUsers);
      }
    } catch (_error) {
      // エラーは無視（オンライン数が取得できなくてもパーティ表示は続行）
    }
  }, []);

  // パーティデータを再取得する関数
  const refetchParties = useCallback(async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);
      
      const result = await getParties({
        gameTitle: title,
        ...(urlMode ? { mode: urlMode } : {}),
        limit: 50,
      });
      
      setParties(result.parties || []);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [title, urlMode]);

  // 手動更新ハンドラー
  const handleManualRefresh = async () => {
    // イベント追跡はButtonコンポーネントで自動的に行われる
    setIsRefreshing(true);
    const startTime = Date.now();
    await Promise.all([
      refetchParties(false), // 手動更新時はloading表示しない
      fetchOnlineUsers() // 念のため明示的に呼ぶ（refetchParties内でも呼ばれるが問題ない）
    ]);
    // 最低300msはアニメーションを表示（体感速度向上のため）
    const elapsed = Date.now() - startTime;
    if (elapsed < 300) {
      await new Promise(resolve => setTimeout(resolve, 300 - elapsed));
    }
    setIsRefreshing(false);
  };

  
  // URLパラメータが変更された場合に状態を更新
  useEffect(() => {
    setStartTimeFilter(urlStartTime);
  }, [urlStartTime]);
  
  // ゲームに応じたランク範囲を取得する関数
  const getDefaultRankRange = useCallback((gameId: string): [number, number] => {
    const gameRanks = gameMasterData?.ranks?.filter(rank => rank.gameId === gameId).sort((a, b) => a.order - b.order) || [];
    const maxRankIndex = gameRanks.length - 1;
    return [0, maxRankIndex];
  }, [gameMasterData]);

  // ゲームに応じたプレイスタイルを取得する関数
  const getDefaultStyleTags = useCallback((gameId: string): string[] => {
    const gameStyles = gameMasterData?.styleTags?.filter(tag => tag.gameId === gameId) || [];
    return gameStyles.map(style => style.tagId);
  }, [gameMasterData]);

  // デフォルトデバイス一覧を取得する関数
  const getDefaultDevices = useCallback((): string[] => {
    // 静的ファイルから直接取得されるため、常に利用可能
    if (!gameMasterData.devices?.length) {
      return [];
    }
    return gameMasterData.devices.map((device) => device.id);
  }, [gameMasterData]);

  // デフォルトVCツール一覧を取得する関数
  const getDefaultVcTools = useCallback((): string[] => {
    // 静的ファイルから直接取得されるため、常に利用可能
    if (!gameMasterData.vcTools?.length) {
      return [];
    }
    return gameMasterData.vcTools.map((tool) => tool.id);
  }, [gameMasterData]);

  // フィルター状態管理
  const [filters, setFilters] = useState<FilterState>({
    rankRange: [0, 7], // 初期値（後で動的に更新）
    devices: [], // 初期値（後で動的に更新）
    vcTool: [], // 初期値（後で動的に更新）
    styleTags: [], // 初期値（後で動的に更新）
    ageGroup: ['10s', '20s', '30s', 'any'],
    requireFull: []
  });

  // パーティ参加確認ハンドラー
  const handleJoinPartyClick = async (party: PartyWithDetails) => {
    if (!isAuthenticated) {
      // 認証が必要な場合は認証ダイアログを表示
      setIsAuthDialogOpen(true);
      return;
    }

    // パーティ状況を最新に更新
    const latestPartyStatus = await refetchPartyStatus();
    
    // 最新の状態を直接チェック
    const currentIsParticipating = latestPartyStatus.isParticipating && latestPartyStatus.partyId;
    if (currentIsParticipating) {
      setIsPartyLimitDialogOpen(true);
      return;
    }
    
    setSelectedParty(party);
    // ロールの初期値を全選択に設定
    const gameRoles = gameMasterData?.roles?.filter(role => role.gameId === title) || [];
    const allRoleIds = gameRoles.map(role => role.roleId);
    setSelectedRoles(allRoleIds);
    setCompanionRoles({}); // 仲間のロールをリセット
    setSelectedUserForRole('representative'); // 初期値は代表者
    setIsJoinConfirmDialogOpen(true);
  };

  // パーティ参加実行ハンドラー
  const handleJoinPartyConfirm = async () => {
    if (!selectedParty) return;

    // ロールが必須のゲームでロールが選択されていない場合はエラー
    const gameRoles = gameMasterData?.roles?.filter(role => role.gameId === title) || [];
    if (gameRoles.length > 0 && selectedRoles.length === 0) {
      toast.error('希望ロールを最低1つ選択してください');
      return;
    }

    setIsJoining(true); // 参加処理開始

    try {
      // イベント追跡はButtonコンポーネントで自動的に行われる
      // 追加情報が必要な場合は、trackButtonClickのパラメータに含める

      const result = await joinParty(selectedParty.id, {
        roles: selectedRoles,
        companionCount: companionCount,
        companionRoles: Object.fromEntries(
          Object.entries(companionRoles).map(([key, value]) => [key.toString(), value])
        ) // 仲間のロール { [companionIndex]: string[] } - キーを文字列に変換
      });

      if (!result.success) {
        throw new Error(result.message || 'パーティの参加に失敗しました');
      }

      // 成功時の処理
      toast.success(result.message || 'パーティに参加しました！');
      
      // モーダルを閉じる
      setIsJoinConfirmDialogOpen(false);
      setSelectedParty(null);
      setSelectedRoles([]); // ロール選択もリセット
      setCompanionRoles({}); // 仲間のロールもリセット
      setSelectedUserForRole('representative'); // 選択中のユーザーもリセット（代表者に戻す）
      setCompanionCount(0); // 仲間数もリセット

      // /homeに遷移
      router.push('/home/participating');

    } catch (error) {
      
      // エラーメッセージを表示
      toast.error('パーティの参加に失敗しました', error instanceof Error ? error.message : undefined);
      
      // 状態の不整合を防ぐため、パーティ一覧を再取得してフロントエンドの状態を同期
      await refetchParties();
      
      // エラー時もモーダルを閉じる
      setIsJoinConfirmDialogOpen(false);
      setSelectedParty(null);
      setSelectedRoles([]); // ロール選択もリセット
      setCompanionRoles({}); // 仲間のロールもリセット
      setSelectedUserForRole('representative'); // 選択中のユーザーもリセット（代表者に戻す）
      setCompanionCount(0); // 仲間数もリセット
    } finally {
      setIsJoining(false); // 参加処理終了
    }
  };



  const handleGameChange = (newGameId: string) => {
    // イベント追跡はButtonコンポーネントで自動的に行われる
    // 新しいゲームIDの検索ページにリダイレクト
    router.push(`/search/${newGameId}`);
  };

  // ゲームが有効かどうかをチェック
  const foundGame = gameMasterData.games.find((g) => g.id === title);
  const isValidGame = !!foundGame;

  useEffect(() => {
    // 静的ファイルから直接取得されるため、常に利用可能
    if (foundGame) {
      // 新しい構造化データを使用
      const modes = gameMasterData.modes?.filter((m) => m.gameId === title) ?? [];
      const state = useGameStore.getState();
      // modesをmodeIdベースに変換
      const mappedModes = modes.map(m => ({ id: m.modeId, name: m.name }));
      if (state.selectedGame?.id !== foundGame.id || JSON.stringify(state.selectedModes) !== JSON.stringify(mappedModes)) {
        state.setGameAndModes(foundGame, mappedModes);
      }
      
      // ゲームが変更された時にフィルターのランク範囲とプレイスタイルを更新
      const newRankRange = getDefaultRankRange(title);
      const newStyleTags = getDefaultStyleTags(title);
      const newDevices = getDefaultDevices();
      const newVcTools = getDefaultVcTools();
      setFilters((prev: FilterState) => ({
        ...prev,
        rankRange: newRankRange,
        styleTags: newStyleTags,
        devices: prev.devices.length ? prev.devices : newDevices,
        vcTool: prev.vcTool.length ? prev.vcTool : newVcTools
      }));
    }
  }, [title, foundGame, getDefaultRankRange, getDefaultStyleTags, getDefaultDevices, getDefaultVcTools, gameMasterData.modes]);

  useEffect(() => {
    if (urlMode) {
      // setModeIdはストア側で存在確認と補正が走る
      useGameStore.getState().setModeId(urlMode);
    }
  }, [urlMode]);

  // パーティデータを取得（初回読み込み時のみloading表示）
  // ゲーム関連データは静的ファイルから直接取得されるため、待機不要
  useEffect(() => {
    refetchParties(true); // 初回読み込み時はloading表示
    // 初回読み込み時のみアクティブユーザー数を取得（サイト全体の統計のため、ゲームやフィルタ変更時は更新しない）
    fetchOnlineUsers();
  }, [refetchParties, fetchOnlineUsers]);

  // フィルタ変更時はアクティブユーザー数を更新しない（サイト全体の統計のため）

  // ゲーム関連データは静的ファイルから直接取得されるため、常に利用可能

  // 現在のゲームとモードに応じてパーティをフィルタリング
  const filteredParties = parties.filter(party => {
    // ゲームタイトルでフィルタリング
    if (party.gameTitle !== title) return false;
    
    // モードでフィルタリング（URLパラメータがある場合）
    if (urlMode) {
      // モードIDとパーティタイプは大文字小文字を無視して比較
      if (party.type.toLowerCase() !== urlMode.toLowerCase()) return false;
    }
    
    // フィルター適用
    // ランク範囲フィルター
    if (party.rankRange && party.rankRange.length > 0) {
      const hasMatchingRank = party.rankRange.some((rank) => {
        const gameRanks = (gameMasterData?.ranks?.filter(rank => rank.gameId === title).sort((a, b) => a.order - b.order) || []).map(rank => rank.rankId);
        const rankIndex = gameRanks.indexOf(rank);
        return rankIndex >= filters.rankRange[0] && rankIndex <= filters.rankRange[1];
      });
      if (!hasMatchingRank) return false;
    }
    
    // デバイスフィルター（大文字小文字無視）
    if (filters.devices.length > 0 && party.acceptedDevices) {
      // 全選択状態の場合はフィルタリングをスキップ
      const allDevices = getDefaultDevices();
      const isAllSelected = allDevices.every(device => filters.devices.includes(device));
      
      if (!isAllSelected) {
        const hasMatchingDevice = filters.devices.some((device: string) => 
          party.acceptedDevices!.includes(device)
        );
        if (!hasMatchingDevice) return false;
      }
    } else if (filters.devices.length === 0) {
      // デバイスが未選択の場合は何も表示しない
      return false;
    }
    
    // VCツールフィルター
    if (filters.vcTool.length > 0 && party.vcTool) {
      // 全選択状態の場合はフィルタリングをスキップ
      const allVcTools = getDefaultVcTools();
      const isAllSelected = allVcTools.every(vcTool => filters.vcTool.includes(vcTool));
      
      if (!isAllSelected) {
        const hasMatchingVcTool = filters.vcTool.includes(party.vcTool);
        if (!hasMatchingVcTool) return false;
      }
    } else if (filters.vcTool.length === 0) {
      // VCツールが未選択の場合は何も表示しない
      return false;
    }
    
    // プレイスタイルフィルター
    if (filters.styleTags.length > 0 && party.styleTags && party.styleTags.length > 0) {
      const firstStyleTag = party.styleTags[0];
      if (firstStyleTag && !filters.styleTags.includes(firstStyleTag)) {
        return false;
      }
    }
    
    // 年齢スタンスフィルター
    if (filters.ageGroup.length > 0 && party.ageGroup && !filters.ageGroup.includes(party.ageGroup)) {
      return false;
    }
    
    // 成立条件フィルター（フルパーティで成立のみ）
    if (filters.requireFull.length > 0 && filters.requireFull.includes(true)) {
      const requireFullFlag = Boolean(party.requireFull || party.isSoloSq);
      if (!requireFullFlag || (party.members?.length || 0) !== party.maxMembers) {
        return false;
      }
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
  });

  // ソート処理
  const sortedParties = filteredParties.sort((a, b) => {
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

  // 無効なゲームIDの場合はゲーム選択画面を表示
  if (!isValidGame) {
    return (
      <div className="min-h-screen bg-background">
        <GameSelectionScreen
          title="ゲームを選んで検索"
          description="まずはプレイしたいゲームを選択してください。次の画面でモードや条件を絞り込めます。"
          onSelect={handleGameChange}
        />
      </div>
    );
  }

  return (
      <div className="min-h-screen bg-background">
      <SearchHeader 
        filters={filters}
        onFiltersChange={setFilters}
        defaultStart={urlStartTime}
        onChange={({ start }) => setStartTimeFilter(start)}
        gameId={title}
        modeId={urlMode}
        onGameChange={handleGameChange}
      />
      <main className="pt-28">
        <div className="max-w-2xl mx-auto px-2 pb-4">
          {/* アクティブユーザー数表示と更新ボタン（常に表示） */}
          {!error && (
            <>
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex-1"></div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleManualRefresh}
                  disabled={isRefreshing || loading}
                  className="text-xs"
                >
                  <RefreshSpinner size="sm" spinning={isRefreshing} className="mr-1" />
                  更新
                </Button>
                <div className="flex-1 flex justify-end">
                  <div className="text-xs text-muted-foreground text-center">
                    <div>アクティブユーザー</div>
                    {onlineUsers !== null ? (
                      <div className={`font-semibold text-foreground ${isRefreshing ? 'opacity-50' : ''}`}>
                        {isRefreshing ? (
                          <span className="inline-flex items-center gap-1">
                            <RefreshSpinner size="sm" />
                            {(onlineUsers + 10).toLocaleString()}人
                          </span>
                        ) : (
                          `${(onlineUsers + 10).toLocaleString()}人`
                        )}
                      </div>
                    ) : (
                      <LoadingSpinner text="読み込み中" size="sm" inline />
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-center mb-4">
                <div className="w-1/3 border-t border-border"></div>
              </div>
            </>
          )}

          <div className="flex justify-center">
            {error && (
              <div className="text-destructive py-8">エラー: {error}</div>
            )}
            {loading && !error && (
              <LoadingSpinner text="読み込み中..." />
            )}
            {!loading && !error && (
              <PartyList
                parties={sortedParties.map(party => ({
                    id: party.id,
                    gameTitle: party.gameTitle,
                    hostId: party.hostId,
                    host: {
                      id: party.host?.id || party.hostId,
                      name: party.host?.name || 'Unknown',
                      displayID: party.host?.displayID || 'unknown',
                      ...(party.host?.avatarUrl && { avatarUrl: party.host.avatarUrl })
                    },
                    members: (party.members || []).map(member => {
                      const memberWithCompanion = member as typeof member & {
                        isCompanion?: boolean;
                        companionIndex?: number | null;
                        representativeMemberId?: string | null;
                      };
                      return {
                        id: member.id,
                        userId: member.userId,
                        ...(member.roles && { roles: member.roles }),
                        isCompanion: memberWithCompanion.isCompanion ?? false,
                        companionIndex: memberWithCompanion.companionIndex ?? null,
                        representativeMemberId: memberWithCompanion.representativeMemberId ?? null,
                        user: {
                          id: member.user?.id || member.userId,
                          name: member.user?.name || 'Unknown',
                          displayID: member.user?.displayID || 'unknown',
                          ...(member.user?.avatarUrl && { avatarUrl: member.user.avatarUrl })
                        }
                      };
                    }),
                    partyStatus: party.partyStatus as 'open' | 'closed',
                    recruitmentStatus: party.recruitmentStatus as 'available' | 'full',
                    memberCount: party.members?.length || 0,
                    maxMembers: party.maxMembers,
                    startAt: party.startAt,
                    message: party.message,
                    vcTool: party.vcTool,
                    acceptedDevices: party.acceptedDevices,
                    rankRange: party.rankRange,
                    styleTags: party.styleTags,
                    ageGroup: party.ageGroup || undefined,
                    roles: party.roles,
                    requireFull: party.requireFull,
                    isSoloSq: party.isSoloSq
                  }))}
                {...(user?.id ? { currentUserId: user.id } : {})}
                onJoinParty={(partyId: string) => {
                  const party = sortedParties.find(p => p.id === partyId);
                  if (party) {
                    // イベント追跡はButtonコンポーネントで自動的に行われる
                    handleJoinPartyClick(party);
                  }
                }}
                className="space-y-2 w-full max-w-md"
              />
            )}
          </div>
        </div>
      </main>

      <div className="relative">
        <CreatePartyButton gameId={title} />
        {sortedParties.length === 0 && (
          <div className="fixed bottom-24 right-6 w-14 h-14 rounded-full z-40 pointer-events-none">
            <div className="absolute inset-0 rounded-full border-2 border-amber-400/60 animate-ping" style={{ animationDuration: '3s' }}></div>
            <div className="absolute inset-0 rounded-full border-2 border-amber-400/40 animate-ping" style={{ animationDelay: '1.5s', animationDuration: '3s' }}></div>
            <div className="absolute inset-0 rounded-full border-2 border-amber-400/20 animate-ping" style={{ animationDelay: '3s', animationDuration: '3s' }}></div>
          </div>
        )}
      </div>

      <Dialog open={isJoinConfirmDialogOpen} onOpenChange={setIsJoinConfirmDialogOpen}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            このパーティに参加しますか？
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
          </DialogDescription>
          
          {/* 仲間数選択 */}
          {selectedParty && (
            <CompanionCountSelector
              value={companionCount}
              onChange={(newCount) => {
                // 最大メンバー数から現在のメンバー数と代表者（1人）を引いた残り枠を計算
                const currentMemberCount = selectedParty.members?.length || 0;
                const remainingSlots = selectedParty.maxMembers - currentMemberCount - 1; // -1は代表者分
                const newCompanionCount = Math.min(Math.max(0, remainingSlots), newCount, 10);
                // 新しく追加された仲間のロールを全選択に設定
                if (newCompanionCount > companionCount) {
                  const newCompanionRoles = { ...companionRoles };
                  // 新しく追加された仲間のインデックス
                  const newCompanionIndex = newCompanionCount;
                  // 全ロールを取得
                  const gameRoles = gameMasterData?.roles?.filter(role => role.gameId === title) || [];
                  const allRoleIds = gameRoles.map(role => role.roleId);
                  newCompanionRoles[newCompanionIndex] = allRoleIds;
                  setCompanionRoles(newCompanionRoles);
                }
                setCompanionCount(newCompanionCount);
              }}
              maxCount={selectedParty ? Math.max(0, selectedParty.maxMembers - (selectedParty.members?.length || 0) - 1) : 0}
              disabled={isJoining}
            />
          )}
          
          {/* パーティカード表示 */}
          {selectedParty && (
            <div className="-mx-2">
              <PartyCard
                  party={{
                   id: selectedParty.id,
                   gameTitle: selectedParty.gameTitle,
                   hostId: selectedParty.hostId,
                   host: {
                     id: selectedParty.host?.id || selectedParty.hostId,
                     name: selectedParty.host?.name || 'Unknown',
                     displayID: selectedParty.host?.displayID || 'unknown',
                     ...(selectedParty.host?.avatarUrl && { avatarUrl: selectedParty.host.avatarUrl })
                   },
                   members: [
                     // 既存のメンバー
                     ...(selectedParty.members || []).map(member => {
                       const memberWithCompanion = member as typeof member & {
                         isCompanion?: boolean;
                         companionIndex?: number | null;
                         representativeMemberId?: string | null;
                       };
                       return {
                         id: member.id,
                         userId: member.userId,
                         ...(member.roles && { roles: member.roles }),
                         isCompanion: memberWithCompanion.isCompanion ?? false,
                         companionIndex: memberWithCompanion.companionIndex ?? null,
                         representativeMemberId: memberWithCompanion.representativeMemberId ?? null,
                         user: {
                           id: member.user?.id || member.userId,
                           name: member.user?.name || 'Unknown',
                           displayID: member.user?.displayID || 'unknown',
                           ...(member.user?.avatarUrl && { avatarUrl: member.user.avatarUrl })
                         }
                       };
                     }),
                     // プレビュー用：現在のユーザー（代表者）
                     ...(user?.id ? [{
                       id: 'preview-representative',
                       userId: user.id,
                       roles: selectedRoles,
                       isCompanion: false,
                       companionIndex: null,
                       representativeMemberId: null,
                       user: {
                         id: user.id,
                         name: userData?.name || 'あなた',
                         displayID: userData?.displayID || 'あなた',
                         avatarUrl: getImageUrl(userData?.avatarUrl, 'AVATAR')
                       }
                     }] : []),
                     // プレビュー用：仲間
                     ...Array.from({ length: companionCount }, (_, i) => ({
                       id: `preview-companion-${i + 1}`,
                       userId: user?.id || 'current-user',
                       roles: companionRoles[i + 1] || selectedRoles, // 仲間のロールがあれば使用、なければ代表者のロール
                       isCompanion: true,
                       companionIndex: i + 1,
                       representativeMemberId: 'preview-representative',
                       user: {
                         id: user?.id || 'current-user',
                         name: userData?.name || 'あなた',
                         displayID: userData?.displayID || 'あなた',
                         avatarUrl: getImageUrl(userData?.avatarUrl, 'AVATAR')
                       }
                     }))
                   ],
                  partyStatus: selectedParty.partyStatus as 'open' | 'closed',
                  recruitmentStatus: selectedParty.recruitmentStatus as 'available' | 'full',
                  memberCount: (selectedParty.members?.length || 0) + (user?.id ? 1 : 0) + companionCount,
                  maxMembers: selectedParty.maxMembers,
                  startAt: selectedParty.startAt,
                  message: selectedParty.message,
                  vcTool: selectedParty.vcTool,
                  acceptedDevices: selectedParty.acceptedDevices,
                  rankRange: selectedParty.rankRange,
                  styleTags: selectedParty.styleTags,
                  ageGroup: selectedParty.ageGroup || undefined,
                  roles: selectedParty.roles,
                  requireFull: selectedParty.requireFull,
                  isSoloSq: selectedParty.isSoloSq
                }}
                {...(user?.id ? { currentUserId: user.id } : {})}
                className="w-full"
                onMemberClick={(_memberId, isCompanion, companionIndex) => {
                  if (isCompanion && companionIndex) {
                    setSelectedUserForRole(`companion-${companionIndex}`);
                    // 仲間のロールが未設定の場合は代表者のロールを初期値として設定
                    if (!companionRoles[companionIndex]) {
                      setCompanionRoles(prev => ({
                        ...prev,
                        [companionIndex]: [...selectedRoles]
                      }));
                    }
                  } else {
                    setSelectedUserForRole('representative');
                  }
                }}
                selectedMemberId={
                  selectedUserForRole === 'representative' 
                    ? 'preview-representative' 
                    : selectedUserForRole?.startsWith('companion-')
                      ? `preview-${selectedUserForRole}`
                      : null
                }
              />
            </div>
          )}
          
          {/* 希望ロール選択 - ロールがあるゲームのみ表示 */}
          {(() => {
            const gameRoles = gameMasterData?.roles?.filter(role => role.gameId === title) || [];
            if (gameRoles.length === 0) return null;
            
            return (
              <RoleSelectionSection
                gameRoles={gameRoles}
                selectedUserForRole={selectedUserForRole}
                selectedRoles={selectedRoles}
                companionRoles={companionRoles}
                onRoleToggle={(roleId) => {
                  setSelectedRoles(prev => 
                    prev.includes(roleId)
                      ? prev.filter(r => r !== roleId)
                      : [...prev, roleId]
                  );
                }}
                onCompanionRoleToggle={(companionIndex, roleId) => {
                  setCompanionRoles(prev => {
                    const companionRoleList = prev[companionIndex] || selectedRoles;
                    return {
                      ...prev,
                      [companionIndex]: companionRoleList.includes(roleId)
                        ? companionRoleList.filter(r => r !== roleId)
                        : [...companionRoleList, roleId]
                    };
                  });
                }}
                userName={userData?.name || 'あなた'}
                gameId={title}
                gameMasterData={gameMasterData}
                hasValidationError={false}
              />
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
              {isJoining ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>参加中...</span>
                </div>
              ) : (
                '参加する'
              )}
            </Button>
            <Button 
              onClick={() => {
                setIsJoinConfirmDialogOpen(false);
                setSelectedParty(null);
                setSelectedRoles([]); // ロール選択もリセット
                setCompanionCount(0); // 仲間数もリセット
              }}
              variant="outline"
              className="w-full"
              disabled={isJoining}
            >
              キャンセル
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 認証ダイアログ */}
      <AuthRequiredDialog
        isOpen={isAuthDialogOpen}
        onClose={() => setIsAuthDialogOpen(false)}
        action="join"
      />

      {/* パーティ参加制限ダイアログ */}
      <PartyLimitDialog
        isOpen={isPartyLimitDialogOpen}
        onClose={() => setIsPartyLimitDialogOpen(false)}
        action="join"
      />
      </div>
  );
}