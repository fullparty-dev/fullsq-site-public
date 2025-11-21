'use client';

import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  /**
   * 表示するテキスト。指定しない場合はスピナーのみ表示
   */
  text?: string;
  /**
   * スピナーのサイズ（デフォルト: 'md'）
   * - 'sm': 小さめ（h-4 w-4）
   * - 'md': 中サイズ（h-8 w-8）
   * - 'lg': 大きめ（h-12 w-12）
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * フルスクリーン表示にするかどうか
   */
  fullScreen?: boolean;
  /**
   * カード内表示にするかどうか
   */
  inCard?: boolean;
  /**
   * インライン表示（テキストと横並び）にするかどうか
   */
  inline?: boolean;
  /**
   * 追加のクラス名
   */
  className?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-8 w-8',
  lg: 'h-12 w-12',
};

/**
 * 共通のローディングスピナーコンポーネント
 * 洗練されたカスタムスピナー（線が回転するタイプ）
 */
export function LoadingSpinner({
  text,
  size = 'md',
  fullScreen = false,
  inCard = false,
  inline = false,
  className,
}: LoadingSpinnerProps) {
  const spinnerSize = sizeClasses[size];
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base';

  // シンプルで確実に動作する円形スピナー
  const spinner = (
    <div
      className={cn(
        spinnerSize,
        'animate-spin rounded-full border-2 border-muted-foreground/20 border-t-muted-foreground'
      )}
      style={{ transformOrigin: 'center center' }}
    />
  );

  // インライン表示
  if (inline) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {spinner}
        {text && <span className={cn('text-muted-foreground', textSize)}>{text}</span>}
      </div>
    );
  }

  // フルスクリーン表示
  if (fullScreen) {
    return (
      <div className={cn('min-h-screen flex items-center justify-center p-4', className)}>
        <div className="text-center">
          <div className="mx-auto mb-4 flex justify-center">
            {spinner}
          </div>
          {text && <p className={cn('text-muted-foreground', textSize)}>{text}</p>}
        </div>
      </div>
    );
  }

  // カード内表示
  if (inCard) {
    return (
      <div className={cn('flex items-center justify-center p-4', className)}>
        <div className="text-center">
          <div className="mx-auto mb-4 flex justify-center">
            {spinner}
          </div>
          {text && <p className={cn('text-muted-foreground', textSize)}>{text}</p>}
        </div>
      </div>
    );
  }

  // デフォルト表示（中央揃え）
  return (
    <div className={cn('flex justify-center py-12', className)}>
      <div className="text-center">
        <div className="mx-auto mb-4 flex justify-center">
          {spinner}
        </div>
        {text && <p className={cn('text-muted-foreground', textSize)}>{text}</p>}
      </div>
    </div>
  );
}

