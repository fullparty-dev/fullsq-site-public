'use client';

import { usePathname } from 'next/navigation';
import Footer from './Footer';

export function ConditionalFooter() {
  const pathname = usePathname();
  
  // フッターを非表示にするページ
  const hideFooterPaths = [
    // 認証関連ページ
    '/auth/login',
    '/auth/register', 
    '/auth/forgot-password',
    '/auth/resend-email',
    '/auth/verify',
    '/auth/verify-email-change',
    '/auth/change-email',
    '/auth/reset-password',
    // システムページ
    '/maintenance',
    '/banned',
    // LP・ヘルプページ
    '/',
    '/how-to-ios',
    '/how-to-android'
  ];
  
  const shouldHideFooter = hideFooterPaths.some(path => pathname.startsWith(path));
  
  if (shouldHideFooter) {
    return null;
  }
  
  return <Footer />;
}
