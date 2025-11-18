'use client';

import { ArrowBigLeftDash } from 'lucide-react';
import { cn } from '@/lib/utils';

type SoloSqIconProps = {
  className?: string;
  scale?: number; // 拡大縮小率（デフォルト: 1.0）
};

export function SoloSqIcon({ className, scale = 1.0 }: SoloSqIconProps) {
  // ベースサイズ: 20px x 20px（フッターと同じ）
  // scaleプロパティで拡大縮小可能（矢印サイズとコンテナサイズが変わり、配置間隔の比率は固定）
  const arrowSize = 12 * scale; // ベース矢印サイズ12px * scale
  const containerSize = 20 * scale; // コンテナサイズもscale倍
  
  // 矢印を中央に近づけるためのオフセット（コンテナサイズの15%内側に配置）
  const offsetPercent = 15;
  
  return (
    <div className={cn('relative flex items-center justify-center', className)} style={{ width: `${containerSize}px`, height: `${containerSize}px` }}>
      {/* 上: 左90度回転（0度 → -90度 = 270度） */}
      <div style={{ 
        position: 'absolute',
        top: `${offsetPercent}%`,
        left: '50%',
        transform: 'translate(-50%, -50%) rotate(-90deg)'
      }}>
        <ArrowBigLeftDash style={{ width: `${arrowSize}px`, height: `${arrowSize}px` }} />
      </div>
      {/* 右: 左90度回転（90度 → 0度） */}
      <div style={{ 
        position: 'absolute',
        right: `${offsetPercent}%`,
        top: '50%',
        transform: 'translate(50%, -50%) rotate(0deg)'
      }}>
        <ArrowBigLeftDash style={{ width: `${arrowSize}px`, height: `${arrowSize}px` }} />
      </div>
      {/* 下: 左90度回転（180度 → 90度） */}
      <div style={{ 
        position: 'absolute',
        bottom: `${offsetPercent}%`,
        left: '50%',
        transform: 'translate(-50%, 50%) rotate(90deg)'
      }}>
        <ArrowBigLeftDash style={{ width: `${arrowSize}px`, height: `${arrowSize}px` }} />
      </div>
      {/* 左: 右90度回転（90度 → 180度） */}
      <div style={{ 
        position: 'absolute',
        left: `${offsetPercent}%`,
        top: '50%',
        transform: 'translate(-50%, -50%) rotate(180deg)'
      }}>
        <ArrowBigLeftDash style={{ width: `${arrowSize}px`, height: `${arrowSize}px` }} />
      </div>
    </div>
  );
}

