"use client";

import { SlidersHorizontal } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import * as React from "react";
import { useMemo, useState, useEffect, useCallback } from "react";


// shadcn/ui components
import Filter, { FilterState } from '@/components/game/Filter';
import GameSelectCard from '@/components/GameSelectCard';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,

} from "@/components/ui/sheet";
import { TabHeader } from '@/components/ui/tab-header';
import { useGameMasterData } from '@/hooks/useGameMasterData';
import { useGameStore } from '@/store/useGameStore';

type SearchHeaderProps = {
  className?: string;
  onFiltersChange?: (filters: FilterState) => void;
  filters?: FilterState;
  onChange?: (filters: { start: string; modeId: string | null }) => void;
  defaultStart?: string;
  defaultModeId?: string;
  gameId?: string;
  modeId?: string | null;
  onGameChange?: (gameId: string) => void;
};

export default function SearchHeader({
  onFiltersChange,
  filters: externalFilters,
  defaultStart = "now",
  onChange,
  gameId,
  modeId: propModeId,
  onGameChange,
}: SearchHeaderProps) {
  const { data: gameMasterData } = useGameMasterData();
  
  // URLパラメータから直接取得（ストア依存を削除）
  const game = gameId ? (gameMasterData?.games.find((g) => g.id === gameId) || null) : null;
  const rawModes = game ? (gameMasterData?.modes?.filter((m) => m.gameId === gameId) ?? []) : [];
  // modesをdisplayOrderでソートしてからmodeIdベースに変換（TabHeaderで使用するため）
  const modes = rawModes
    .sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
    .map(m => ({ id: m.modeId, name: m.name }));
  const modeId = propModeId || (modes[0]?.id ?? null);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // URLパラメータから時間を取得
  const urlStartTime = searchParams?.get('start') || defaultStart;
  const [start, setStart] = useState<string>(urlStartTime);
  
  // URLパラメータが変更された場合に状態を更新
  useEffect(() => {
    setStart(urlStartTime);
  }, [urlStartTime]);
  const [isGameSelectOpen, setIsGameSelectOpen] = useState(false);

  // ゲームに応じたランク範囲を取得する関数
  const getDefaultRankRange = useCallback((gameId?: string): [number, number] => {
    if (!gameId) {
      return [0, 7];
    }
    const gameRanks = gameMasterData?.ranks?.filter(rank => rank.gameId === gameId).sort((a, b) => a.order - b.order) || [];
    const maxRankIndex = gameRanks.length > 0 ? gameRanks.length - 1 : 7;
    return [0, maxRankIndex];
  }, [gameMasterData]);

  // ゲームに応じたプレイスタイルを取得する関数
  const getDefaultStyleTags = useCallback((gameId?: string): string[] => {
    const gameStyles = gameMasterData?.styleTags?.filter(tag => tag.gameId === gameId) || [];
    return gameStyles.map(style => style.tagId);
  }, [gameMasterData?.styleTags]);

  const getDefaultDevices = useCallback((): string[] => {
    // 静的ファイルから直接取得されるため、常に利用可能
    if (!gameMasterData.devices?.length) {
      return [];
    }
    return gameMasterData.devices.map((device) => device.id);
  }, [gameMasterData?.devices]);

  const getDefaultVcTools = useCallback((): string[] => {
    // 静的ファイルから直接取得されるため、常に利用可能
    if (!gameMasterData.vcTools?.length) {
      return [];
    }
    return gameMasterData.vcTools.map((tool) => tool.id);
  }, [gameMasterData?.vcTools]);

  const getDefaultAgeGroups = useCallback((): string[] => {
    if (gameMasterData?.ageGroups?.length) {
      return gameMasterData.ageGroups.map((group) => group.id);
    }
    return ['10s', '20s', '30s', 'any'];
  }, [gameMasterData?.ageGroups]);

  // URLクエリを書き換えるユーティリティ（メモ化）
  const replaceQuery = useCallback(
    (updates: { mode?: string | null; start?: string | null }) => {
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      
      if (updates.mode !== undefined) {
        if (updates.mode) params.set('mode', updates.mode);
        else params.delete('mode');
      }
      
      if (updates.start !== undefined) {
        if (updates.start) params.set('start', updates.start);
        else params.delete('start');
      }
      
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  // URL同期（ストア削除）
  useEffect(() => {
    const urlMode = searchParams?.get('mode');
    if (!urlMode && modeId) {
      replaceQuery({ mode: modeId });
    }
  }, [searchParams, modeId, replaceQuery]);

  // フィルター状態管理
  const [internalFilters, setInternalFilters] = useState<FilterState>({
    rankRange: [0, 7], // 初期値（後で動的に更新）
    devices: [], // 初期値（後で動的に更新）
    vcTool: [], // 初期値（後で動的に更新）
    styleTags: [], // 初期値（後で動的に更新）
    ageGroup: ['10s', '20s', '30s', 'any'],
    requireFull: []
  });

  const filters = externalFilters || internalFilters;
  
  useEffect(() => {
    if (externalFilters) {
      setInternalFilters(externalFilters);
    }
  }, [externalFilters]);

  // gameMasterDataが読み込まれた後にフィルタを更新
  useEffect(() => {
    if (gameMasterData) {
      setInternalFilters(prev => ({
        ...prev,
        devices: prev.devices.length ? prev.devices : getDefaultDevices(),
        vcTool: prev.vcTool.length ? prev.vcTool : getDefaultVcTools(),
        ageGroup: prev.ageGroup.length ? prev.ageGroup : getDefaultAgeGroups(),
      }));
    }
  }, [gameMasterData, getDefaultDevices, getDefaultVcTools, getDefaultAgeGroups]);

  useEffect(() => {
    if (gameMasterData && gameId) {
      const newRankRange = getDefaultRankRange(gameId);
      const newStyleTags = getDefaultStyleTags(gameId);
      
      setInternalFilters(prev => ({
        ...prev,
        rankRange: newRankRange,
        styleTags: newStyleTags
      }));
    }
  }, [gameMasterData, gameId, getDefaultRankRange, getDefaultStyleTags]);
  
  const handleFiltersChange = (newFilters: FilterState) => {
    if (onFiltersChange) {
      onFiltersChange(newFilters);
    } else {
      setInternalFilters(newFilters);
    }
  };

  const handleModeChange = (v: string) => {
    // イベント追跡はTabHeaderコンポーネントで自動的に行われる
    
    // ストアを更新
    useGameStore.getState().setModeId(v);
    
    // URLを更新
    replaceQuery({ mode: v });
    
    // 親コンポーネントに変更を通知
    if (onChange) {
      onChange({ start: start, modeId: v });
    }
  };

  const resetFilters = () => {
    // イベント追跡はButtonコンポーネントで自動的に行われる
    const resetFilters: FilterState = {
      rankRange: getDefaultRankRange(gameId),
      devices: getDefaultDevices(),
      vcTool: getDefaultVcTools(),
      styleTags: getDefaultStyleTags(gameId),
      ageGroup: getDefaultAgeGroups(),
      requireFull: []
    };
    handleFiltersChange(resetFilters);
  };

  const timeOptions = useMemo(() => {
    const arr = [{ value: "now", label: "今すぐ" }];

    const now = new Date();
    const minutes = now.getMinutes();
    const next15 = Math.ceil(minutes / 15) * 15;

    let startDate = new Date(now);
    startDate.setMinutes(next15);
    startDate.setSeconds(0);
    startDate.setMilliseconds(0);

    for (let i = 0; i < 96; i++) {
      const h = String(startDate.getHours()).padStart(2, "0");
      const m = String(startDate.getMinutes()).padStart(2, "0");
      arr.push({ value: `${h}:${m}`, label: `${h}:${m}` });

      startDate = new Date(startDate.getTime() + 15 * 60 * 1000);
    }

    return arr;
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 w-full bg-card border-b border-border shadow-sm">
      <div className="w-full max-w-full bg-card">
        <div className="mx-auto px-3 pt-3 pb-0 grid gap-3">
          {/* 上段：開始時刻 / タイトル / 右側アクション */}
          <div className="flex items-center justify-between gap-2">
            {/* 開始時刻Select */}
            <div className="flex-shrink-0 w-[80px] sm:w-[120px]">
              <Select value={start} onValueChange={(v) => {
                setStart(v);
                // URLを更新
                replaceQuery({ start: v });
                // 親コンポーネントに変更を通知
                onChange?.({ start: v, modeId });
              }}>
                <SelectTrigger className="h-8 w-[100px] sm:w-[120px] text-xs text-foreground">
                  <SelectValue placeholder="開始" />
                </SelectTrigger>
                <SelectContent>
                  {timeOptions.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 中央：ゲーム名 */}
            <div className="flex-grow flex justify-center">
              <button
                type="button"
                onClick={() => setIsGameSelectOpen(true)}
                className={`
                  min-w-0 max-w-[calc(100vw-160px)] truncate text-sm font-semibold
                  px-3 py-0 rounded-lg bg-muted hover:bg-accent transition
                  shadow-sm border border-border
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-ring
                  text-center text-foreground
                `}
                aria-label="タイトル変更"
              >
                {game ? game.name : "ゲーム未選択"}
              </button>
              <Dialog open={isGameSelectOpen} onOpenChange={setIsGameSelectOpen}>
                <DialogContent className="max-w-lg p-6" aria-describedby="game-select-description">
                  <DialogTitle>ゲーム選択</DialogTitle>
                  <DialogDescription id="game-select-description">プレイしたいゲームを選択してください。</DialogDescription>
                  <GameSelectCard
                    onSelect={(gameId) => {
                      if (onGameChange) {
                        onGameChange(gameId);
                      }
                      setIsGameSelectOpen(false);
                    }}
                    disableNavigation={true}
                  />
                </DialogContent>
              </Dialog>
            </div>

            {/* 右側：フィルターボタン */}
            <div className="flex-shrink-0 w-[80px] sm:w-[120px] min-w-0 flex">
              <Sheet>
                <SheetTrigger className="p-1 hover:bg-muted rounded text-muted-foreground ml-auto">
                  <SlidersHorizontal className="h-5 w-5 text-foreground" />
                </SheetTrigger>
                <SheetContent side="right" className="w-full sm:w-[380px] bg-card [&>button]:text-muted-foreground [&>button]:hover:text-foreground" aria-describedby="filter-sheet-description">
                  <SheetHeader className="sr-only">
                    <SheetTitle>フィルター</SheetTitle>
                  </SheetHeader>
                  <div id="filter-sheet-description" className="sr-only">
                    パーティ検索フィルター
                  </div>
                  <div className="flex justify-between items-center p-4 border-b border-border">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-3 py-1 text-sm border border-border rounded hover:bg-muted text-foreground"
                    >
                      リセット
                    </button>
                    <span className="text-lg font-semibold text-foreground flex-1 text-center">フィルター</span>
                    <div className="w-[60px]"></div>
                  </div>
                  <div className="py-4 px-4 overflow-y-auto max-h-[calc(100vh-120px)]">
                    <Filter
                      gameId={gameId || ''}
                      filters={filters}
                      onFiltersChange={handleFiltersChange}
                      onReset={resetFilters}
                      {...(modeId ? { currentMode: modeId } : {})}
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* 下段：モード切替（URL同期付き） */}
          <TabHeader
            value={modeId ?? (modes[0]?.id ?? "")}
            onValueChange={(v: string) => handleModeChange(v)}
            tabs={modes ?? []}
          />
        </div>
      </div>
    </div>
  );
}