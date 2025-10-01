'use client';

import { UserRoundSearch } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { cn } from '@/lib/utils';

import { Button } from './button';


interface UserSearchButtonProps {
  className?: string;
}

export function UserSearchButton({ className }: UserSearchButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    router.push('/search-users');
  };

  return (
    <Button
      onClick={handleClick}
        className={cn(
          'fixed bottom-24 right-6 w-14 h-14 rounded-full z-50 transition-all duration-200',
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-lg',
          'hover:scale-105 active:scale-95',
          'flex items-center justify-center',
          '[&_svg]:!size-5',
          className
        )}
    >
      <UserRoundSearch />
    </Button>
  );
}
