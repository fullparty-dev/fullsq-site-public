'use client';

import React from 'react';
import { Button } from './button';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';

interface FloatingActionButtonProps {
  onClick: () => void;
  icon: React.ReactNode;
  label?: string;
  variant?: 'primary' | 'secondary' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function FloatingActionButton({
  onClick,
  icon,
  label,
  variant = 'primary',
  size = 'md',
  className,
}: FloatingActionButtonProps) {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-14 h-14',
    lg: 'w-16 h-16',
  };

  const variantClasses = {
    primary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-lg',
    secondary: 'bg-muted text-muted-foreground hover:bg-accent shadow-lg',
    accent: 'bg-accent text-accent-foreground hover:bg-accent/80 shadow-lg',
  };

  const iconSizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-7 h-7',
  };

  return (
    <Button
      onClick={onClick}
      className={cn(
        'fixed bottom-24 right-6 rounded-full z-50 transition-all duration-200',
        'hover:scale-105 active:scale-95',
        sizeClasses[size],
        variantClasses[variant],
        'gap-0 [&_svg]:!size-auto',
        className
      )}
    >
      {label ? (
        <div className={cn('flex items-center gap-2', iconSizeClasses[size])}>
          {icon}
          <span className="text-sm font-medium hidden sm:inline">
            {label}
          </span>
        </div>
      ) : (
        <div className={iconSizeClasses[size]}>
          {icon}
        </div>
      )}
    </Button>
  );
}

// パーティ作成用の専用コンポーネント
interface CreatePartyButtonProps {
  onClick: () => void;
  className?: string;
}

export function CreatePartyButton({ onClick, className }: CreatePartyButtonProps) {
  return (
    <FloatingActionButton
      onClick={onClick}
      icon={<Plus className="w-8 h-8" />}
      variant="primary"
      size="md"
      className={className}
    />
  );
}
