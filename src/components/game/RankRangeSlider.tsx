'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

import { useMasterData } from '@/hooks/useMasterData';
// colors.tsは削除され、globals.cssで一元管理

interface RankRangeSliderProps {
  gameId: string;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  className?: string;
}

export default function RankRangeSlider({ gameId, value, onChange, className = '' }: RankRangeSliderProps) {
  const [isDragging, setIsDragging] = useState<'min' | 'max' | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const { data: masterData, loading: masterDataLoading } = useMasterData();
  
  // 指定されたゲームのランク情報を取得
  const GAME_RANKS = (masterData?.gameRankInfos.find(game => game.gameId === gameId)?.ranks as { id: string; name: string; color: string }[]) || [];

  // 全てのフックを最初に定義（条件付きリターンの前）
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !sliderRef.current) return;

    // スライダー外をクリックした場合はドラッグを終了
    const rect = sliderRef.current.getBoundingClientRect();
    
    if (e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top || e.clientY > rect.bottom) {
      setIsDragging(null);
      return;
    }

    const percentage = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const rankIndex = Math.round((percentage / 100) * (GAME_RANKS.length - 1));
    const clampedIndex = Math.max(0, Math.min(GAME_RANKS.length - 1, rankIndex));

    if (isDragging === 'min' && clampedIndex <= value[1]) {
      onChange([clampedIndex, value[1]]);
    } else if (isDragging === 'max' && clampedIndex >= value[0]) {
      onChange([value[0], clampedIndex]);
    }
  }, [isDragging, value, onChange, GAME_RANKS.length]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging || !sliderRef.current) return;

    // スライダー外をタッチした場合はドラッグを終了
    const rect = sliderRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    if (!touch) return;
    
    if (touch.clientX < rect.left || touch.clientX > rect.right ||
        touch.clientY < rect.top || touch.clientY > rect.bottom) {
      setIsDragging(null);
      return;
    }

    // cancelableがtrueの場合のみpreventDefaultを実行
    if (e.cancelable) {
      e.preventDefault(); // タッチイベントでスクロールを防ぐ
    }

    const percentage = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100));
    const rankIndex = Math.round((percentage / 100) * (GAME_RANKS.length - 1));
    const clampedIndex = Math.max(0, Math.min(GAME_RANKS.length - 1, rankIndex));

    if (isDragging === 'min' && clampedIndex <= value[1]) {
      onChange([clampedIndex, value[1]]);
    } else if (isDragging === 'max' && clampedIndex >= value[0]) {
      onChange([value[0], clampedIndex]);
    }
  }, [isDragging, value, onChange, GAME_RANKS.length]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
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

  // イベントハンドラー関数
  const handleMouseDown = (e: React.MouseEvent, handle: 'min' | 'max') => {
    e.preventDefault();
    setIsDragging(handle);
  };

  const handleTouchStart = (_e: React.TouchEvent, handle: 'min' | 'max') => {
    // タッチイベントではpreventDefaultを呼ばない
    setIsDragging(handle);
  };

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
          className="relative h-8 bg-muted rounded-lg cursor-pointer"
          onMouseDown={(e) => {
            if (!isDragging) {
              const rect = sliderRef.current?.getBoundingClientRect();
              if (rect) {
                const percentage = ((e.clientX - rect.left) / rect.width) * 100;
                // 最も近いランクインデックスを計算
                const rankIndex = Math.round((percentage / 100) * (GAME_RANKS.length - 1));
                const clampedIndex = Math.max(0, Math.min(GAME_RANKS.length - 1, rankIndex));
                
                // どちらのハンドルに近いか判定
                const minDistance = Math.abs(clampedIndex - value[0]);
                const maxDistance = Math.abs(clampedIndex - value[1]);
                
                if (minDistance <= maxDistance) {
                  onChange([clampedIndex, value[1]]);
                } else {
                  onChange([value[0], clampedIndex]);
                }
              }
            }
          }}
        >
          {/* ランクマーカー（色のみ表示） */}
          <div className="absolute inset-0 flex justify-between items-center">
            {GAME_RANKS.map((rank: { id: string; name: string; color: string }, index: number) => (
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
          <div
            className="absolute top-1/2 w-6 h-6 bg-card border-2 border-secondary rounded-full cursor-pointer transform -translate-y-1/2 -translate-x-1/2 shadow-lg hover:shadow-xl transition-shadow"
            style={{ left: `${getPosition(value[0])}%` }}
            onMouseDown={(e) => handleMouseDown(e, 'min')}
            onTouchStart={(e) => handleTouchStart(e, 'min')}
          >
            <div className="w-full h-full flex items-center justify-center">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getRankColor(value[0]) }}
              />
            </div>
          </div>

          {/* 最大値ハンドル */}
          <div
            className="absolute top-1/2 w-6 h-6 bg-card border-2 border-secondary rounded-full cursor-pointer transform -translate-y-1/2 -translate-x-1/2 shadow-lg hover:shadow-xl transition-shadow"
            style={{ left: `${getPosition(value[1])}%` }}
            onMouseDown={(e) => handleMouseDown(e, 'max')}
            onTouchStart={(e) => handleTouchStart(e, 'max')}
          >
            <div className="w-full h-full flex items-center justify-center">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getRankColor(value[1]) }}
              />
            </div>
          </div>
        </div>


      </div>
    </div>
  );
}
