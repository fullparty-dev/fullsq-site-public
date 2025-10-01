import { useCallback, useRef, useState, TouchEventHandler } from 'react';

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  enabled?: boolean;
}

export function usePullToRefresh({ 
  onRefresh, 
  threshold = 80, 
  enabled = true 
}: UsePullToRefreshOptions) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  
  const startY = useRef(0);
  const isDragging = useRef(false);

  const handleTouchStart: TouchEventHandler<HTMLDivElement> = useCallback((e) => {
    if (!enabled || isRefreshing) return;
    
    if (document.documentElement.scrollTop === 0 && e.touches[0]) {
      startY.current = e.touches[0].clientY;
      isDragging.current = true;
      setIsPulling(true);
    }
  }, [enabled, isRefreshing]);

  const handleTouchMove: TouchEventHandler<HTMLDivElement> = useCallback((e) => {
    if (!isDragging.current || !enabled || isRefreshing || !e.touches[0]) return;

    const currentY = e.touches[0].clientY;
    const distance = Math.max(0, currentY - startY.current);
    
    if (distance > 0) {
      e.preventDefault();
      const resistance = 0.6;
      const resistedDistance = distance * resistance;
      setPullDistance(Math.min(resistedDistance, threshold * 1.2));
    }
  }, [enabled, isRefreshing, threshold]);

  const handleTouchEnd: TouchEventHandler<HTMLDivElement> = useCallback(async () => {
    if (!isDragging.current || !enabled) return;

    isDragging.current = false;
    setIsPulling(false);

    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(threshold);
      
      try {
        await onRefresh();
      } catch (_error) {
        // エラーログは既にUIで通知するためconsoleは不要
      } finally {
        setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 300);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, threshold, onRefresh, enabled, isRefreshing]);

  // ドキュメントレベルのイベントリスナーは削除
  // コンポーネントレベルでイベントハンドラーを使用

  return {
    isRefreshing,
    pullDistance,
    isPulling,
    shouldShowIndicator: isPulling || isRefreshing,
    progress: Math.min(pullDistance / threshold, 1),
    willRefresh: pullDistance >= threshold,
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd
  };
}