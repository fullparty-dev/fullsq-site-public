'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import * as Sentry from '@sentry/nextjs';

import { resetAuthOnPageLoad } from '@/lib/auth';
import { ensureConnection, disconnectConnection } from '@/lib/realtime-client';
import { useRealtime } from '@/hooks/useRealtime';
import { useAuthStore } from '@/store/authStore';
import { useMaintenanceStore } from '@/store/useMaintenanceStore';
import { setUserProperties } from '@/lib/analytics';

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
  const hasInitializedRef = useRef(false);
  
  // 認証チェックをスキップするページ（スプラッシュスクリーンも表示しない）
  const skipAuthPages = [
    '/',           // LP
    '/banned',     // BANページ
    '/maintenance', // メンテナンスページ
    '/auth/login', // ログインページ
    '/auth/register', // 登録ページ
    '/auth/verify', // 認証ページ
    '/auth/verify-email-change', // メール変更認証ページ
    '/privacy',    // プライバシー設定
    '/privacy-policy', // プライバシーポリシー
    '/terms',      // 利用規約
    '/cookies',    // Cookieポリシー
    '/support',    // お問い合わせ
    '/how-to-ios', // iOS設定方法
    '/how-to-android', // Android設定方法
    '/search',     // 検索ページ（公開）
  ];
  
  const shouldSkipAuth = skipAuthPages.some(page => pathname === page || pathname.startsWith(page + '/'));

  // SentryとGA4にユーザーコンテキストを設定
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
      
      // GA4にユーザーIDを設定
      try {
        setUserProperties(userData.id, {
          displayID: userData.displayID,
          username: userData.displayID,
        });
      } catch {
        // GA4が利用できない場合は無視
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

  // SSEイベント: メンテナンス通知
  useRealtime(
    {
      maintenance: (data: unknown) => {
        const maintenanceData = data as {
          isMaintenance: boolean;
          isAnnouncement: boolean;
          status?: string;
          startAt?: string | null;
          endAt?: string | null;
          message?: string | null;
        };

        // メンテナンスストアを更新（最新の状態を取得）
        const { setMaintenanceInfo: setInfo } = useMaintenanceStore.getState();
        setInfo({
          id: '',
          isMaintenance: maintenanceData.isMaintenance,
          isAnnouncement: maintenanceData.isAnnouncement,
          status: maintenanceData.status || 'active',
          startAt: maintenanceData.startAt ?? null,
          endAt: maintenanceData.endAt ?? null,
          message: maintenanceData.message ?? null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });

        // メンテナンス開始時はリダイレクト（管理者・開発者は除外）
        // 最新の認証状態を取得
        const { isAuthenticated: currentAuth, userData: currentUserData } = useAuthStore.getState();
        const currentPathname = window.location.pathname;
        
        if (maintenanceData.isMaintenance && currentAuth && currentUserData) {
          const isAdmin = currentUserData.account?.role === 'admin';
          const isDeveloper = currentUserData.account?.specialFlags?.includes('developer');
          
          if (!isAdmin && !isDeveloper && currentPathname !== '/maintenance') {
            router.push('/maintenance');
          }
        }
      },
      ban: (data: unknown) => {
        const banData = data as {
          action: 'ban' | 'unban';
          accountStatus: string;
          reason?: string | null;
        };

        // BANされた場合は即座にリダイレクト
        const currentPathname = window.location.pathname;
        if (banData.action === 'ban' && banData.accountStatus === 'banned') {
          if (currentPathname !== '/banned') {
            router.push(`/banned?status=banned&reason=${encodeURIComponent(banData.reason || '')}`);
          }
        }
      }
    },
    isAuthenticated && !!userData
  );

  // メンテナンス情報の初回取得（SSEが接続される前のフォールバック）
  useEffect(() => {
    if (!maintenanceInfo && isAuthenticated) {
      fetchMaintenanceInfo();
    }
  }, [isAuthenticated, maintenanceInfo, fetchMaintenanceInfo]);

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

    // 認証チェックをスキップするページかどうか

    if (shouldSkipAuth || hasInitializedRef.current) {
      return;
    }

    hasInitializedRef.current = true;

    // ページロード時の認証状態リセット
    resetAuthOnPageLoad();
    
    // 認証状態の初期化
    initialize();
    // shouldSkipAuthはpathnameから計算されるため依存配列に含めない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialize, pathname]);

  return <>{children}</>;
}
