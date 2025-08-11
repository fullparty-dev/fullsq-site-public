'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface FloatingActionButtonProps {
  onClick: () => void;
  className?: string;
}

export function FloatingActionButton({ onClick, className = '' }: FloatingActionButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant="default"
      size="icon"
      className={`
        fixed bottom-24 right-6 
        w-12 h-12 
        rounded-full 
        bg-blue-500 hover:bg-blue-600 
        text-white 
        shadow-lg hover:shadow-xl 
        transition-all duration-200 
        z-50
        flex items-center justify-center
        [&_svg]:!size-6
        ${className}
      `}
    >
      <Plus />
    </Button>
  );
}
