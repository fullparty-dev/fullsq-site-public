import { useCallback, useEffect, useRef, useState } from 'react';
import type { TouchEvent as ReactTouchEvent } from 'react';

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
  const scrollElement = useRef<HTMLElement | null>(null);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!enabled || isRefreshing) return;
    
    const element = scrollElement.current || document.documentElement;
    // ページが一番上にスクロールされている場合のみ有効
    if (element.scrollTop === 0) {
      startY.current = e.touches[0].clientY;
      isDragging.current = true;
      setIsPulling(true);
    }
  }, [enabled, isRefreshing]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging.current || !enabled || isRefreshing) return;

    const currentY = e.touches[0].clientY;
    const distance = Math.max(0, currentY - startY.current);
    
    if (distance > 0) {
      // スクロールを防ぐ
      e.preventDefault();
      // より自然な抵抗感（X風）
      const resistance = 0.6;
      const resistedDistance = distance * resistance;
      setPullDistance(Math.min(resistedDistance, threshold * 1.2));
    }
  }, [enabled, isRefreshing, threshold]);

  const handleTouchEnd = useCallback(async () => {
    if (!isDragging.current || !enabled) return;

    isDragging.current = false;
    setIsPulling(false);

    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(threshold);
      
      try {
        // 最低1秒間はくるくるを表示
        await Promise.all([
          onRefresh(),
          new Promise(resolve => setTimeout(resolve, 1000))
        ]);
      } catch (error) {
        console.error('リフレッシュエラー:', error);
        // エラー時も最低1秒待つ
        await new Promise(resolve => setTimeout(resolve, 1000));
      } finally {
        // アニメーション用の遅延（X風）
        setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 300);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, threshold, onRefresh, enabled, isRefreshing]);

  // React用のタッチイベントハンドラー
  const handleReactTouchStart = useCallback((e: ReactTouchEvent) => {
    if (!enabled || isRefreshing) return;
    
    const element = scrollElement.current || document.documentElement;
    // ページが一番上にスクロールされている場合のみ有効
    if (element.scrollTop === 0) {
      startY.current = e.touches[0].clientY;
      isDragging.current = true;
      setIsPulling(true);
    }
  }, [enabled, isRefreshing]);

  const handleReactTouchMove = useCallback((e: ReactTouchEvent) => {
    if (!isDragging.current || !enabled || isRefreshing) return;

    const currentY = e.touches[0].clientY;
    const distance = Math.max(0, currentY - startY.current);
    
    if (distance > 0) {
      // React SyntheticEventではpreventDefaultを呼ばない
      // より自然な抵抗感（X風）
      const resistance = 0.6;
      const resistedDistance = distance * resistance;
      setPullDistance(Math.min(resistedDistance, threshold * 1.2));
    }
  }, [enabled, isRefreshing, threshold]);

  const handleReactTouchEnd = useCallback(async () => {
    if (!isDragging.current || !enabled) return;

    isDragging.current = false;
    setIsPulling(false);

    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(threshold);
      
      try {
        // 最低1秒間はくるくるを表示
        await Promise.all([
          onRefresh(),
          new Promise(resolve => setTimeout(resolve, 1000))
        ]);
      } catch (error) {
        console.error('リフレッシュエラー:', error);
        // エラー時も最低1秒待つ
        await new Promise(resolve => setTimeout(resolve, 1000));
      } finally {
        // アニメーション用の遅延（X風）
        setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 300);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, threshold, onRefresh, enabled, isRefreshing]);

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, enabled]);

  // スクロール要素の参照を設定
  const setScrollElement = useCallback((element: HTMLElement | null) => {
    scrollElement.current = element;
  }, []);

  return {
    isRefreshing,
    pullDistance,
    isPulling,
    setScrollElement,
    // プルインジケーターの表示状態
    shouldShowIndicator: isPulling || isRefreshing,
    // プル進捗率 (0-1)
    progress: Math.min(pullDistance / threshold, 1),
    // リフレッシュトリガー状態
    willRefresh: pullDistance >= threshold,
    // React用タッチイベントハンドラー
    onTouchStart: handleReactTouchStart,
    onTouchMove: handleReactTouchMove,
    onTouchEnd: handleReactTouchEnd
  };
}
