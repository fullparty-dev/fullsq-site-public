'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { resetAuthOnPageLoad } from '@/lib/auth';

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    // ページロード時の認証状態リセット
    resetAuthOnPageLoad();
    
    // 認証状態の初期化
    initialize();
  }, [initialize]);

  return <>{children}</>;
}
