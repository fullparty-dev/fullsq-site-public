"use client";

import * as React from "react";
import { useMemo, useState, useEffect, useRef } from "react";
import { useGameStore } from "@/store/useGameStore";
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

// zustand persist helpers (typed, no any)
type PersistHelpers = {
  hasHydrated: () => boolean;
  onFinishHydration: (cb: () => void) => () => void;
};

type StoreWithPersist = typeof useGameStore & { persist?: PersistHelpers };
const storeWithPersist = useGameStore as StoreWithPersist;

// shadcn/ui components (make sure these are installed; commands below in chat)
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { SlidersHorizontal, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import GameSelectCard from '@/components/GameSelectCard';

export type SearchHeaderMode = "search" | "host";

type Props = {
  mode: SearchHeaderMode; // 'search' | 'host'
  className?: string;
  onOpenGameSelect?: () => void; // ゲーム切替モーダルなどを開く
  onSubmitHost?: () => void; // ホスト作成の投稿ボタン
  onChange?: (filters: { start: string; modeId: string | null }) => void; // 検索条件の通知
  defaultStart?: string; // 初期開始時刻 (例: 'now')
  defaultModeId?: string; // 初期モードID (例: 'casual')
};

export default function SearchHeader({
  mode,
  className,
  // onOpenGameSelect: _onOpenGameSelect,
  onSubmitHost,
  onChange,
  defaultStart = "now",
  // defaultModeId: _defaultModeId,
}: Props) {
  const game = useGameStore((s) => s.selectedGame);
  const modes = useGameStore((s) => s.selectedModes);
  const modeId = useGameStore((s) => s.selectedModeId);
  const setModeId = useGameStore((s) => s.setModeId);

  // URLと同期するためのナビゲーションAPI
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // persistのハイドレーション完了フラグ
  const [hasHydrated, setHasHydrated] = useState<boolean>(
    storeWithPersist.persist?.hasHydrated?.() ?? false
  );
  useEffect(() => {
    const unsub = storeWithPersist.persist?.onFinishHydration?.(() => setHasHydrated(true));
    // 既にハイドレート済みなら即反映
    if (storeWithPersist.persist?.hasHydrated?.()) setHasHydrated(true);
    return () => { if (unsub) unsub(); };
  }, []);

  // `mode` クエリを書き換えるユーティリティ
  const replaceModeQuery = React.useCallback(
    (id: string | null) => {
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      if (id) params.set('mode', id);
      else params.delete('mode');
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  // ハイドレーション後：
  // 1) URLにmodeがあればストアへ反映
  // 2) なければストアのmodeIdをURLに反映（共有性のため）
  useEffect(() => {
    if (!hasHydrated) return;
    const urlMode = searchParams?.get('mode');
    if (urlMode) {
      if (urlMode !== modeId && typeof urlMode === 'string') {
        setModeId(urlMode);
      }
    } else if (modeId) {
      replaceModeQuery(modeId);
    }
  }, [hasHydrated, searchParams, modeId, setModeId, replaceModeQuery]);

  // 単一モード選択（旧UIのタブ切替的な挙動を踏襲）
  const firstModeId = modes?.[0]?.id ?? null;
  const [start, setStart] = useState<string>(defaultStart);

  const [isGameSelectOpen, setIsGameSelectOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Recalculate scale so content fits within container without horizontal scroll
  const recalcScale = React.useCallback(() => {
    const el = contentRef.current;
    const box = containerRef.current;
    if (!el || !box) return;

    // natural content width (unscaled)
    const contentWidth = el.scrollWidth;
    // Use the immediate parent's width for correct centering (accounts for padding on wrappers)
    const parent = el.parentElement as HTMLElement | null;
    const containerWidth = parent?.clientWidth ?? box.clientWidth;

    if (contentWidth === 0 || containerWidth === 0) {
      el.style.transform = 'none';
      el.style.transformOrigin = 'top left';
      el.style.width = '';
      return;
    }

    const scale = Math.min(1, containerWidth / contentWidth);

    // If no scaling is needed, clear transforms and width lock
    if (scale === 1) {
      el.style.transform = 'none';
      el.style.transformOrigin = 'top left';
      el.style.width = '';
      return;
    }

    const offsetX = (containerWidth - contentWidth * scale) / 2;
    el.style.transform = `translateX(${offsetX}px) scale(${scale})`;
    el.style.transformOrigin = 'top left';
    // lock layout width to natural width so visual scaling is accurate & centered
    el.style.width = `${contentWidth}px`;
  }, []);

  useEffect(() => {
    recalcScale();
  }, [recalcScale, modes, game, start, modeId]);

  useEffect(() => {
    const box = containerRef.current;
    const el = contentRef.current;
    if (!box || !el) return;

    const roBox = new ResizeObserver(() => recalcScale());
    const roEl = new ResizeObserver(() => recalcScale());
    roBox.observe(box);
    roEl.observe(el);

    const onResize = () => recalcScale();
    window.addEventListener('resize', onResize);

    return () => {
      roBox.disconnect();
      roEl.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [recalcScale]);

  useEffect(() => {
    onChange?.({ start, modeId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, modeId]);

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
    <div
      ref={containerRef}
      className="w-full flex justify-center mt-0 pt-0"
      style={{ overflowX: 'hidden' }}
    >
      <div
        className={
          "w-full max-w-full bg-white " +
          (className ?? "")
        }
      >
        <div
          ref={contentRef}
          className="mx-auto px-3 py-3 grid gap-3"
          style={{ willChange: 'transform' }}
        >
        {/* 上段：開始時刻 / タイトル / 右側アクション */}
        <div className="flex items-center justify-between gap-2">
          {/* 開始時刻Select */}
          <div className="flex-shrink-0 w-[80px] sm:w-[120px]">
            <Select value={start} onValueChange={(v) => setStart(v)}>
              <SelectTrigger className="h-8 w-[100px] sm:w-[120px] text-xs text-gray-900">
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
                px-3 py-0 rounded-lg bg-gray-50 hover:bg-gray-100 transition
                shadow-sm border border-gray-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-ring
                text-center text-gray-900
              `}
              aria-label="タイトル変更"
            >
              {game ? game.name : "ゲーム未選択"}
            </button>
            <Dialog open={isGameSelectOpen} onOpenChange={setIsGameSelectOpen}>
              <DialogContent className="max-w-lg p-6">
                <DialogTitle>ゲーム選択</DialogTitle>
                <DialogDescription>プレイしたいゲームを選択してください。</DialogDescription>
                <GameSelectCard
                  onSelect={() => {
                    setIsGameSelectOpen(false);
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>

          {/* 右側 */}
          <div className="flex-shrink-0 w-[80px] sm:w-[120px] min-w-0 flex">
            {mode === "search" ? (
              <Sheet>
                <SheetTrigger className="p-1 hover:bg-gray-100 rounded text-gray-700 ml-auto">
                  <SlidersHorizontal className="h-4 w-4 text-black" />
                </SheetTrigger>
                <SheetContent side="right" className="w-full sm:w-[380px] bg-white">
                  <SheetHeader className="relative text-gray-900">
                    <SheetClose className="absolute top-3 right-3 rounded hover:bg-gray-100 p-1 text-gray-700 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <X className="h-6 w-6" />
                    </SheetClose>
                    <SheetTitle className="text-gray-800">フィルター</SheetTitle>
                  </SheetHeader>
                  <div className="py-4 grid gap-4 text-sm text-gray-900 text-center">
                    <p className="text-muted-foreground">ここにランク / デバイス / VC / キーワードなどの詳細フィルタを配置</p>
                    <Separator />
                    <Button
                      variant="outline"
                      size="sm"
                      className="mx-auto w-full max-w-xs"
                      onClick={() => { /* ここで onChange を叩く or URL 更新 */ }}
                    >
                      適用
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            ) : (
              <Button size="sm" variant="default" onClick={onSubmitHost}>
                募集を投稿する
              </Button>
            )}
          </div>
        </div>

        {/* 下段：モード切替（単一選択 Tabs） */}
        <div className="w-full overflow-x-hidden">
          {/* NOTE: デフォルト補正はストア(setModes)側で行う。ここでの強制補正は永続値を潰しやすい。 */}
          <Tabs
            value={modeId ?? (firstModeId ?? "")}
            onValueChange={(v) => { setModeId(v); replaceModeQuery(v); }}
            className="w-full"
          >
            <TabsList className="flex w-full border-b border-gray-200 bg-transparent rounded-none p-0 overflow-x-hidden max-w-full overflow-y-hidden">
              {(modes ?? []).slice(0, 3).map((m) => (
                <TabsTrigger key={m.id} value={m.id} className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 truncate">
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