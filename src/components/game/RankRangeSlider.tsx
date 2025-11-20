'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

import { useMasterData } from '@/hooks/useMasterData';
import { analytics } from '@/lib/analytics';
// colors.tsは削除され、globals.cssで一元管理

interface RankRangeSliderProps {
  gameId: string;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  className?: string;
  sliderLabel?: string; // スライダーのラベルを識別するためのプロパティ（自動追跡用）
  disableTracking?: boolean; // イベント追跡を無効化するオプション
}

export default function RankRangeSlider({ gameId, value, onChange, className = '', sliderLabel, disableTracking = false }: RankRangeSliderProps) {
  const [isDragging, setIsDragging] = useState<'min' | 'max' | null>(null);
  const pendingOverlapRef = useRef(false);
  const dragStartXRef = useRef<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const { data: masterData, loading: masterDataLoading } = useMasterData();
  
  // 指定されたゲームのランク情報を取得（order順にソート）
  const GAME_RANKS = masterData?.ranks
    ?.filter(rank => rank.gameId === gameId)
    .sort((a, b) => a.order - b.order) || [];

  // 全てのフックを最初に定義（条件付きリターンの前）
  const resolveOverlapHandle = useCallback((clientX: number, currentHandle: 'min' | 'max' | null): 'min' | 'max' | null => {
    if (!pendingOverlapRef.current || dragStartXRef.current === null) return currentHandle;
    const delta = clientX - dragStartXRef.current;
    if (Math.abs(delta) < 3) {
      return currentHandle;
    }
    const nextHandle = delta > 0 ? 'max' : 'min';
    setIsDragging(nextHandle);
    pendingOverlapRef.current = false;
    return nextHandle;
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !sliderRef.current) return;

    const rect = sliderRef.current.getBoundingClientRect();
    const clampedX = Math.min(Math.max(e.clientX, rect.left), rect.right);

    const activeHandle = resolveOverlapHandle(clampedX, isDragging);
    if (!activeHandle) return;

    const percentage = Math.max(0, Math.min(100, ((clampedX - rect.left) / rect.width) * 100));
    const rankIndex = Math.round((percentage / 100) * (GAME_RANKS.length - 1));
    const clampedIndex = Math.max(0, Math.min(GAME_RANKS.length - 1, rankIndex));

    if (activeHandle === 'min' && clampedIndex <= value[1]) {
      const newValue: [number, number] = [clampedIndex, value[1]];
      onChange(newValue);
      // スライダー操作イベントを自動追跡
      if (!disableTracking) {
        const label = sliderLabel || `rank_range_${gameId}`;
        analytics.trackSliderChange(label, newValue);
      }
    } else if (activeHandle === 'max' && clampedIndex >= value[0]) {
      const newValue: [number, number] = [value[0], clampedIndex];
      onChange(newValue);
      // スライダー操作イベントを自動追跡
      if (!disableTracking) {
        const label = sliderLabel || `rank_range_${gameId}`;
        analytics.trackSliderChange(label, newValue);
      }
    }
  }, [isDragging, value, onChange, GAME_RANKS.length, resolveOverlapHandle, gameId, sliderLabel, disableTracking]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging || !sliderRef.current) return;

    const rect = sliderRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    if (!touch) return;
    
    if (e.cancelable) {
      e.preventDefault(); // タッチイベントでスクロールを防ぐ
    }

    const clampedX = Math.min(Math.max(touch.clientX, rect.left), rect.right);

    const activeHandle = resolveOverlapHandle(clampedX, isDragging);
    if (!activeHandle) return;

    const percentage = Math.max(0, Math.min(100, ((clampedX - rect.left) / rect.width) * 100));
    const rankIndex = Math.round((percentage / 100) * (GAME_RANKS.length - 1));
    const clampedIndex = Math.max(0, Math.min(GAME_RANKS.length - 1, rankIndex));

    if (activeHandle === 'min' && clampedIndex <= value[1]) {
      const newValue: [number, number] = [clampedIndex, value[1]];
      onChange(newValue);
      // スライダー操作イベントを自動追跡
      if (!disableTracking) {
        const label = sliderLabel || `rank_range_${gameId}`;
        analytics.trackSliderChange(label, newValue);
      }
    } else if (activeHandle === 'max' && clampedIndex >= value[0]) {
      const newValue: [number, number] = [value[0], clampedIndex];
      onChange(newValue);
      // スライダー操作イベントを自動追跡
      if (!disableTracking) {
        const label = sliderLabel || `rank_range_${gameId}`;
        analytics.trackSliderChange(label, newValue);
      }
    }
  }, [isDragging, value, onChange, GAME_RANKS.length, resolveOverlapHandle, gameId, sliderLabel, disableTracking]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
    pendingOverlapRef.current = false;
    dragStartXRef.current = null;
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
      document.addEventListener('touchend', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('touchmove', handleTouchMove);
        document.removeEventListener('touchend', handleMouseUp);
      };
    }
    return undefined;
  }, [isDragging, handleMouseMove, handleTouchMove, handleMouseUp]);

  // 条件付きリターンをHooksの後に配置
  if (masterDataLoading) {
    return (
      <div className={`w-full h-12 bg-muted animate-pulse rounded ${className}`}>
        <div className="text-xs text-muted-foreground p-2">読み込み中...</div>
      </div>
    );
  }

  if (!masterData || GAME_RANKS.length === 0) {
    return (
      <div className={`w-full h-12 bg-muted rounded ${className}`}>
        <div className="text-xs text-destructive p-2">ランク情報が見つかりません</div>
      </div>
    );
  }

  const getPosition = (index: number) => {
    // 両端の余白をなくし、正確にランクマーカーに合わせる
    if (index === 0) return 0;
    if (index === GAME_RANKS.length - 1) return 100;
    return (index / (GAME_RANKS.length - 1)) * 100;
  };

  const getRankLabel = (index: number) => {
    return GAME_RANKS[index]?.name || '';
  };

  const getRankColor = (index: number) => {
    return GAME_RANKS[index]?.color || 'hsl(var(--theme-muted-foreground))';
  };

  const HITBOX_PX = 18;

  const getHandleAtPoint = (clientX: number): 'min' | 'max' | 'both' | null => {
    if (!sliderRef.current) return null;
    const rect = sliderRef.current.getBoundingClientRect();
    const minPos = rect.left + (getPosition(value[0]) / 100) * rect.width;
    const maxPos = rect.left + (getPosition(value[1]) / 100) * rect.width;

    const withinMin = Math.abs(clientX - minPos) <= HITBOX_PX;
    const withinMax = Math.abs(clientX - maxPos) <= HITBOX_PX;

    if (withinMin && withinMax) return 'both';
    if (withinMin) return 'min';
    if (withinMax) return 'max';
    return null;
  };

  const startDragFromPoint = (clientX: number) => {
    const handle = getHandleAtPoint(clientX);
    if (!handle) return false;

    dragStartXRef.current = clientX;

    if (handle === 'both') {
      pendingOverlapRef.current = true;
      setIsDragging('min');
    } else {
      pendingOverlapRef.current = false;
      setIsDragging(handle);
    }
    return true;
  };

  const handleTrackMouseDownCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (startDragFromPoint(e.clientX)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleTrackTouchStartCapture = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;

    if (startDragFromPoint(touch.clientX)) {
      if (e.cancelable) {
        e.preventDefault();
      }
      e.stopPropagation();
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 選択されたランクレンジ表示 */}
      <div className="flex justify-between items-center text-sm">
        <div className="flex items-center gap-2">
          {value[0] === value[1] ? (
            // 同じランクの場合
            <div className="flex items-center gap-1">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: getRankColor(value[0]) }}
              />
              <span className="font-medium text-foreground text-xs">
                {getRankLabel(value[0])}
              </span>
            </div>
          ) : (
            // 異なるランクの場合
            <>
              <div className="flex items-center gap-1">
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: getRankColor(value[0]) }}
                />
                <span className="font-medium text-foreground text-xs">
                  {getRankLabel(value[0])}
                </span>
              </div>
              <span className="text-muted-foreground">〜</span>
              <div className="flex items-center gap-1">
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: getRankColor(value[1]) }}
                />
                <span className="font-medium text-foreground text-xs">
                  {getRankLabel(value[1])}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* スライダー */}
      <div className="relative">
        <div
          ref={sliderRef}
          className="relative h-8 bg-muted rounded-lg cursor-default select-none"
          onMouseDownCapture={handleTrackMouseDownCapture}
          onTouchStartCapture={handleTrackTouchStartCapture}
        >
          {/* ランクマーカー（色のみ表示） */}
          <div className="absolute inset-0 flex justify-between items-center">
            {GAME_RANKS.map((rank, index) => (
              <div
                key={rank.id}
                className="flex flex-col items-center absolute"
                style={{ left: `${getPosition(index)}%`, transform: 'translateX(-50%)' }}
              >
                <div
                  className="w-1 h-3 rounded-full"
                  style={{ backgroundColor: rank.color }}
                />
              </div>
            ))}
          </div>

          {/* 選択範囲の背景 */}
          <div
            className="absolute h-full bg-secondary/30 rounded-lg"
            style={{
              left: `${getPosition(value[0])}%`,
              width: `${getPosition(value[1]) - getPosition(value[0])}%`
            }}
          />

          {/* 最小値ハンドル */}
          <button
            type="button"
            className="absolute top-1/2 w-8 h-8 bg-card border-2 border-secondary rounded-full cursor-grab active:cursor-grabbing transform -translate-y-1/2 -translate-x-1/2 shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
            style={{ left: `${getPosition(value[0])}%` }}
            aria-label={`最低ランク ${getRankLabel(value[0])}`}
          >
            <div className="w-full h-full flex items-center justify-center">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getRankColor(value[0]) }}
              />
            </div>
          </button>

          {/* 最大値ハンドル */}
          <button
            type="button"
            className="absolute top-1/2 w-8 h-8 bg-card border-2 border-secondary rounded-full cursor-grab active:cursor-grabbing transform -translate-y-1/2 -translate-x-1/2 shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
            style={{ left: `${getPosition(value[1])}%` }}
            aria-label={`最高ランク ${getRankLabel(value[1])}`}
          >
            <div className="w-full h-full flex items-center justify-center">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getRankColor(value[1]) }}
              />
            </div>
          </button>
        </div>


      </div>
    </div>
  );
}
