'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { resetAuthOnPageLoad } from '@/lib/auth';

interface MaintenanceInfo {
  isMaintenance: boolean;
  isAnnouncement: boolean;
  status?: string;
  startAt?: string;
  endAt?: string;
  message?: string;
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialize = useAuthStore((state) => state.initialize);
  const { isAuthenticated, userData } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const [maintenanceInfo, setMaintenanceInfo] = useState<MaintenanceInfo | null>(null);
  const [isMaintenanceCheckComplete, setIsMaintenanceCheckComplete] = useState(false);

  // メンテナンス情報の取得
  useEffect(() => {
    const fetchMaintenanceInfo = async () => {
      try {
        const response = await fetch('/api/maintenance');
        if (response.ok) {
          const responseData = await response.json();
          setMaintenanceInfo(responseData.data);
        }
      } catch {
        // エラーは無視
      } finally {
        setIsMaintenanceCheckComplete(true);
      }
    };

    fetchMaintenanceInfo();
  }, []);

  // BANチェック
  useEffect(() => {
    if (!isAuthenticated || !userData) {
      return;
    }

    // BAN状態チェック
    if (userData.account?.accountStatus === 'banned') {
      router.push('/banned');
      return;
    }
  }, [isAuthenticated, userData, router]);

  // メンテナンス制御
  useEffect(() => {
    if (!isMaintenanceCheckComplete || !isAuthenticated || !userData) {
      return;
    }

    // メンテナンスページにいる場合はスキップ
    if (pathname === '/maintenance') {
      return;
    }

    // メンテナンス中でない場合は何もしない
    if (!maintenanceInfo?.isMaintenance) {
      return;
    }

    // 管理者または開発者フラグを持つユーザーは通過
    const isAdmin = userData?.account?.role === 'admin';
    const isDeveloper = userData?.account?.specialFlags?.includes('developer');

    if (!isAdmin && !isDeveloper) {
      router.push('/maintenance');
    }
  }, [isMaintenanceCheckComplete, isAuthenticated, maintenanceInfo, userData, router, pathname]);

  useEffect(() => {
    // initialize関数の存在チェック
    if (!initialize || typeof initialize !== 'function') {
      return;
    }

    // 認証チェックをスキップするページ
    const skipAuthPages = [
      '/',           // LP
      '/banned',     // BANページ
      '/maintenance', // メンテナンスページ
      '/auth/login', // ログインページ
      '/auth/register', // 登録ページ
      '/auth/verify', // 認証ページ
      '/auth/verify-email-change', // メール変更認証ページ
      '/privacy',    // プライバシーポリシー
      '/terms',      // 利用規約
      '/faq',        // FAQ
      '/support',    // サポート
      '/how-to-ios', // iOS設定方法
      '/how-to-android', // Android設定方法
    ];

    // 認証チェックをスキップするページかどうか
    const shouldSkipAuth = skipAuthPages.some(page => pathname === page || pathname.startsWith(page + '/'));

    if (shouldSkipAuth) {
      return;
    }

    // ページロード時の認証状態リセット
    resetAuthOnPageLoad();
    
    // 認証状態の初期化
    initialize();
  }, [initialize, pathname]);

  return <>{children}</>;
}
