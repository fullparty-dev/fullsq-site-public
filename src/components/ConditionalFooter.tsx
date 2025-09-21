'use client';

import { usePathname } from 'next/navigation';
import Footer from './Footer';

export function ConditionalFooter() {
  const pathname = usePathname();
  
  // 認証関連のページではフッタを非表示
  const hideFooterPaths = [
    '/auth/login',
    '/auth/register', 
    '/auth/forgot-password',
    '/auth/resend-email',
    '/auth/verify',
    '/auth/verify-email-change',
    '/auth/change-email',
    '/auth/reset-password'
  ];
  
  const shouldHideFooter = hideFooterPaths.some(path => pathname.startsWith(path));
  
  if (shouldHideFooter) {
    return null;
  }
  
  return <Footer />;
}
