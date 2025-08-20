"use client";

import * as React from "react";
import { useMemo, useState } from "react";
// shadcn/ui components
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import GameSelectCard from '@/components/GameSelectCard';

type PostHeaderProps = {
  className?: string;
  onSubmitHost?: () => void;
  defaultStart?: string;
  game?: { id: string; name: string } | null;
  modes?: { id: string; name: string }[];
  modeId?: string | null;
  onModeChange?: (modeId: string) => void;
  onGameChange?: (gameId: string) => void;
  onStartTimeChange?: (startTime: string) => void;
};

export default function PostHeader({
  onSubmitHost,
  defaultStart = "now",
  game,
  modes = [],
  modeId,
  onModeChange,
  onGameChange,
  onStartTimeChange,
}: PostHeaderProps) {


  // URLパラメータを直接使用
  const start = defaultStart;
  const [isGameSelectOpen, setIsGameSelectOpen] = useState(false);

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
                onStartTimeChange?.(v);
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
                      // ゲーム選択後の処理
                      // 親コンポーネント（PostPage）にゲームIDを通知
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

            {/* 右側：投稿ボタン */}
            <div className="flex-shrink-0 w-[80px] sm:w-[120px] min-w-0 flex">
              <Button 
                size="sm" 
                variant="default" 
                onClick={onSubmitHost}
                className="ml-auto bg-secondary text-secondary-foreground hover:bg-secondary/80"
              >
                投稿
              </Button>
            </div>
          </div>

          {/* 下段：モード切替 */}
          <div className="w-full overflow-x-hidden">
            <Tabs
              value={modeId ?? (firstModeId ?? "")}
              onValueChange={(v) => onModeChange?.(v)}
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
