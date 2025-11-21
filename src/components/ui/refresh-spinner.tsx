'use client';

import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RefreshSpinnerProps {
  /**
   * スピナーのサイズ（デフォルト: 'md'）
   * - 'sm': 小さめ（h-3 w-3）
   * - 'md': 中サイズ（h-4 w-4）
   * - 'lg': 大きめ（h-5 w-5）
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * スピナーを表示するかどうか（デフォルト: true）
   */
  spinning?: boolean;
  /**
   * 追加のクラス名
   */
  className?: string;
}

const sizeClasses = {
  sm: 'h-3 w-3',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

/**
 * 更新・リフレッシュ用のスピナーコンポーネント
 * ボタン内などで使用することを想定
 */
export function RefreshSpinner({
  size = 'md',
  spinning = true,
  className,
}: RefreshSpinnerProps) {
  const spinnerSize = sizeClasses[size];

  return (
    <RefreshCw 
      className={cn(
        spinnerSize,
        spinning && 'animate-spin',
        className
      )} 
    />
  );
}

