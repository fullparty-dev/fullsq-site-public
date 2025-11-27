"use client";

import * as React from "react";
import { useState } from "react";

import GameSelectCard from '@/components/GameSelectCard';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TabHeader } from '@/components/ui/tab-header';
import { SoloSqIcon } from '@/components/ui/solosq-icon';

type SoloSqHeaderProps = {
  className?: string;
  onStartMatching?: () => void;
  game?: { id: string; name: string } | null;
  modes?: { id: string; name: string }[];
  modeId?: string | null;
  onModeChange?: (modeId: string) => void;
  onGameChange?: (gameId: string) => void;
  isSubmitting?: boolean;
};

export default function SoloSqHeader({
  onStartMatching,
  game,
  modes = [],
  modeId,
  onModeChange,
  onGameChange,
  isSubmitting = false
}: SoloSqHeaderProps) {
  const [isGameSelectOpen, setIsGameSelectOpen] = useState(false);

  return (
    <div 
      className="fixed left-0 right-0 z-40 w-full bg-card border-b border-border shadow-sm"
      style={{ top: 'var(--banner-height, 42px)' }}
    >
      <div className="w-full max-w-full bg-card">
        <div className="mx-auto px-3 pt-3 pb-0 grid gap-3">
          {/* 上段：開始時刻 / ゲーム名 / 右側アクション */}
          <div className="flex items-center justify-between gap-2">
            {/* 開始時刻Select（今すぐのみ選択可能） */}
            <div className="flex-shrink-0 w-[80px] sm:w-[120px]">
              <Select value="now">
                <SelectTrigger className="h-8 w-[100px] sm:w-[120px] text-xs text-foreground">
                  <SelectValue placeholder="開始" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="now">今すぐ</SelectItem>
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

            {/* 右側：マッチング開始ボタン */}
            <div className="flex-shrink-0 min-w-0 flex">
              <Button 
                size="sm" 
                variant="default" 
                onClick={onStartMatching}
                disabled={isSubmitting || !game}
                className="ml-auto border border-amber-400/80 bg-secondary text-secondary-foreground hover:bg-secondary/80 flex items-center gap-1"
              >
                <SoloSqIcon scale={0.7} />
                {isSubmitting ? '開始中...' : '開始'}
              </Button>
            </div>
          </div>

          {/* 下段：モード切替 */}
          <TabHeader
            value={modeId ?? (modes[0]?.id ?? "")}
            onValueChange={(v) => onModeChange?.(v)}
            tabs={modes ?? []}
          />
        </div>
      </div>
    </div>
  );
}


