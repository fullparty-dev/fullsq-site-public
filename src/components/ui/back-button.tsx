'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { cn } from '@/lib/utils';

import { Button } from './button';

interface BackButtonProps {
  href?: string; // 指定されていない場合はブラウザバック
  className?: string;
}

export function BackButton({ href, className }: BackButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    if (href) {
      router.push(href);
    } else {
      router.back();
    }
  };

  return (
    <Button
      onClick={handleClick}
      className={cn(
        'fixed bottom-24 left-6 w-14 h-14 rounded-full z-50 transition-all duration-200',
        'bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-lg',
        'hover:scale-105 active:scale-95',
        className
      )}
      aria-label="戻る"
    >
      <ArrowLeft className="h-6 w-6" />
    </Button>
  );
}

