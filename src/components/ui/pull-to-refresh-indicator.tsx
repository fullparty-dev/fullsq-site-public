import { RotateCcw } from 'lucide-react';

interface PullToRefreshIndicatorProps {
  isVisible: boolean;
  isRefreshing: boolean;
  progress: number;
  pullDistance: number;
}

export function PullToRefreshIndicator({
  isVisible,
  isRefreshing,
  progress,
  pullDistance
}: PullToRefreshIndicatorProps) {
  // プル中またはリフレッシュ中は常に表示
  if (!isVisible && !isRefreshing) return null;

  return (
    <div 
      className="absolute top-16 left-0 right-0 z-10 flex justify-center transition-all duration-300 ease-out"
      style={{
        transform: `translateY(${Math.max(0, pullDistance * 0.2)}px)`,
        opacity: Math.min(progress * 1.5, 1)
      }}
    >
      <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-full shadow-md">
        <RotateCcw 
          className={`h-4 w-4 text-[hsl(var(--ui-white))] transition-all duration-200 ${
            isRefreshing ? 'animate-spin' : ''
          }`}
          style={{
            transform: isRefreshing ? 'rotate(0deg)' : `rotate(${progress * 360}deg)`
          }}
        />
      </div>
    </div>
  );
}
