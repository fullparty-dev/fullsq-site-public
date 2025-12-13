'use client';

import Link from 'next/link';
import * as React from 'react';
import { forwardRef } from 'react';

import { analytics } from '@/lib/analytics';

interface TrackedLinkProps extends React.ComponentProps<typeof Link> {
  children: React.ReactNode;
  disableTracking?: boolean; // イベント追跡を無効化するオプション
}

export const TrackedLink = forwardRef<HTMLAnchorElement, TrackedLinkProps>(
  ({ href, children, disableTracking = false, onClick, ...props }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      // イベント追跡（無効化されていない場合）
      if (!disableTracking) {
        const linkText = typeof children === 'string' 
          ? children 
          : React.isValidElement(children) && typeof (children.props as { children?: string })?.children === 'string'
            ? (children.props as { children: string }).children
            : String(href);
        const linkUrl = typeof href === 'string' ? href : href.pathname || '';
        analytics.trackLinkClick(linkText, linkUrl);
      }
      
      // 元のonClickハンドラーを実行
      onClick?.(e);
    };

    return (
      <Link
        ref={ref}
        href={href}
        onClick={handleClick}
        {...props}
      >
        {children}
      </Link>
    );
  }
);
TrackedLink.displayName = 'TrackedLink';

