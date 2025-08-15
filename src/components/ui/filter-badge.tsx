import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface FilterBadgeProps {
  children: React.ReactNode;
  selected: boolean;
  onClick: () => void;
  className?: string;
  icon?: React.ReactNode;
}

export function FilterBadge({ 
  children, 
  selected, 
  onClick, 
  className,
  icon 
}: FilterBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "cursor-pointer transition-colors",
        selected
          ? "bg-blue-50 text-blue-700 border-blue-200 md:hover:bg-blue-100"
          : "bg-gray-50 text-gray-400 border-gray-100 md:hover:bg-gray-100",
        icon && "flex items-center gap-1",
        className
      )}
      onClick={onClick}
    >
      {icon}
      {children}
    </Badge>
  );
}
