'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';

import { analytics } from '@/lib/analytics';

function PageTransitionTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const previousPathRef = useRef<string | null>(null);

  useEffect(() => {
    const currentPath = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');
    
    if (previousPathRef.current && previousPathRef.current !== currentPath) {
      // ページ遷移イベントを追跡
      analytics.trackPageTransition(previousPathRef.current, currentPath);
    }
    
    previousPathRef.current = currentPath;
  }, [pathname, searchParams]);

  return null;
}

export function PageTransitionTracker() {
  return (
    <Suspense fallback={null}>
      <PageTransitionTrackerInner />
    </Suspense>
  );
}

