"use client";

import * as React from "react";
import { useMemo, useState, useEffect, useCallback } from "react";

import { useRouter, usePathname, useSearchParams } from 'next/navigation';

// shadcn/ui components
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
  SheetClose,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import GameSelectCard from '@/components/GameSelectCard';
import ApexFilter, { ApexFilterState } from '@/components/game/apex/Filter';
import { SlidersHorizontal, X } from "lucide-react";
import { ALL_GAMES, ALL_GAME_MODES } from '@/lib/constants/masterData';

type SearchHeaderProps = {
  className?: string;
  onFiltersChange?: (filters: ApexFilterState) => void;
  filters?: ApexFilterState;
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
  // URLパラメータから直接取得（ストア依存を削除）
  const game = gameId ? ALL_GAMES.find((g) => g.id === gameId) || null : null;
  const modes = game ? (ALL_GAME_MODES.find((m) => m.gameId === gameId)?.modes ?? []) : [];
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
  const [internalFilters, setInternalFilters] = useState<ApexFilterState>({
    rankRange: [0, 7],
    devices: ['PC', 'PS', 'XBOX', 'SWITCH'],
    vcTool: ['DISCORD', 'IN_GAME', 'PS_PARTY', 'SWITCH', 'NONE'],
    styleTags: ['killmove', 'antimove', 'hide', 'enjoy'],
    ageGroup: ['10s', '20s', '30s', 'any'],
    requireFull: [true, false]
  });

  const filters = externalFilters || internalFilters;
  
  useEffect(() => {
    if (externalFilters) {
      setInternalFilters(externalFilters);
    }
  }, [externalFilters]);
  
  const handleFiltersChange = (newFilters: ApexFilterState) => {
    if (onFiltersChange) {
      onFiltersChange(newFilters);
    } else {
      setInternalFilters(newFilters);
    }
  };

  const handleModeChange = (v: string) => {
    // URLを更新（ストア更新は不要）
    replaceQuery({ mode: v });
    
    // 親コンポーネントに変更を通知
    if (onChange) {
      onChange({ start: start, modeId: v });
    }
  };

  const resetFilters = () => {
    const resetFilters: ApexFilterState = {
      rankRange: [0, 7] as [number, number],
      devices: ['PC', 'PS', 'XBOX', 'SWITCH'],
      vcTool: ['DISCORD', 'IN_GAME', 'PS_PARTY', 'SWITCH', 'NONE'],
      styleTags: ['killmove', 'antimove', 'hide', 'enjoy'],
      ageGroup: ['10s', '20s', '30s', 'any'],
      requireFull: [true, false]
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

  const firstModeId = modes?.[0]?.id ?? null;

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
                  <SlidersHorizontal className="h-4 w-4 text-foreground" />
                </SheetTrigger>
                <SheetContent side="right" className="w-full sm:w-[380px] bg-background" aria-describedby="filter-sheet-description">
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
                    <span className="text-lg font-semibold text-foreground">フィルター</span>
                    <SheetClose className="rounded hover:bg-muted p-1 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <X className="h-6 w-6" />
                    </SheetClose>
                  </div>
                  <div className="py-4 px-4 overflow-y-auto max-h-[calc(100vh-120px)]">
                    <ApexFilter
                      filters={filters}
                      onFiltersChange={handleFiltersChange}
                      onReset={resetFilters}
                      currentMode={modeId || undefined}
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* 下段：モード切替（URL同期付き） */}
          <div className="w-full overflow-x-hidden">
            <Tabs
              value={modeId ?? (firstModeId ?? "")}
              onValueChange={(v: string) => handleModeChange(v)}
              className="w-full"
            >
              <TabsList className="flex w-full border-b border-border bg-transparent rounded-none p-0 overflow-x-hidden max-w-full overflow-y-hidden">
                {(modes ?? []).slice(0, 3).map((m) => (
                  <TabsTrigger key={m.id} value={m.id} className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none bg-transparent border-b-[6px] border-transparent data-[state=active]:border-secondary data-[state=active]:text-secondary truncate">
                    {m.name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}