'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

import { resetAuthOnPageLoad } from '@/lib/auth';
import { ensureConnection, disconnectConnection } from '@/lib/realtime-client';
import { useAuthStore } from '@/store/authStore';
import { useMaintenanceStore } from '@/store/useMaintenanceStore';

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialize = useAuthStore((state) => state.initialize);
  const { isAuthenticated, userData } = useAuthStore();
  const { info: maintenanceInfo, fetchMaintenanceInfo } = useMaintenanceStore();
  const pathname = usePathname();
  const router = useRouter();

  // Sentryにユーザーコンテキストを設定
  useEffect(() => {
    if (isAuthenticated && userData) {
      try {
        Sentry.setUser({
          id: userData.id,
          username: userData.displayID,
        });
      } catch {
        // Sentryが利用できない場合は無視
      }
    } else {
      try {
        Sentry.setUser(null);
      } catch {
        // Sentryが利用できない場合は無視
      }
    }
  }, [isAuthenticated, userData]);

  // SSE接続の管理（ログイン時に確立、ログアウト時に切断）
  useEffect(() => {
    if (isAuthenticated && userData) {
      // ログイン時: SSE接続を確立
      ensureConnection();
    } else {
      // ログアウト時: SSE接続を切断
      disconnectConnection();
    }
  }, [isAuthenticated, userData]);

  // メンテナンス情報の取得（グローバルストアを使用）
  useEffect(() => {
    if (!maintenanceInfo) {
      fetchMaintenanceInfo();
    }
  }, [maintenanceInfo, fetchMaintenanceInfo]);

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
    if (!isAuthenticated || !userData || !maintenanceInfo) {
      return;
    }

    // メンテナンスページにいる場合はスキップ
    if (pathname === '/maintenance') {
      return;
    }

    // メンテナンス中でない場合は何もしない
    if (!maintenanceInfo.isMaintenance) {
      return;
    }

    // 管理者または開発者フラグを持つユーザーは通過
    const isAdmin = userData?.account?.role === 'admin';
    const isDeveloper = userData?.account?.specialFlags?.includes('developer');

    if (!isAdmin && !isDeveloper) {
      router.push('/maintenance');
    }
  }, [isAuthenticated, maintenanceInfo, userData, router, pathname]);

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
      '/support',    // お問い合わせ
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
