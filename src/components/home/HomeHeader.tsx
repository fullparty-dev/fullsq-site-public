'use client';

import { Users, History, Menu, CircleUserRound, GlobeLock, LogOut, RectangleEllipsis, Shield, ChevronLeft, MessageCircle, UserPlus, FileText } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { TabHeader } from '@/components/ui/tab-header';
import { useAuth } from '@/hooks/useAuth';
import { getJsonFromStorage } from '@/lib/json-utils';
import { STORAGE_KEYS } from '@/lib/constants';
import { useConfirmModal } from '@/components/ui/confirm-modal';

import { NotificationBell } from '../ui/notification-bell';
// colors.tsは削除され、globals.cssで一元管理

// ログインボタンコンポーネント（useSearchParamsをSuspenseでラップ）
function LoginButton({ pathname, isMenuButton = false }: { pathname: string; isMenuButton?: boolean }) {
  const searchParams = useSearchParams();
  
  const getLoginHref = () => {
    if (pathname === '/') {
      return '/auth/login'; // LPの場合はnextパラメータなし
    }
    const currentPath = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');
    return `/auth/login?next=${encodeURIComponent(currentPath)}`;
  };
  
  if (isMenuButton) {
    return (
      <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
        <Link href={getLoginHref()}>
          <CircleUserRound className="h-5 w-5 mr-2" />
          ログイン
        </Link>
      </Button>
    );
  }
  
  return (
    <Button variant="default" size="sm" className="bg-secondary hover:bg-secondary/90 text-secondary-foreground" asChild>
      <Link href={getLoginHref()}>
        ログイン
      </Link>
    </Button>
  );
}

// 共通のヘッダー部分（メニュー、ロゴ、通知）
export function CommonHeader({ 
  showBackButton = false, 
  backTo = null,
  showBorder = false
}: { 
  showBackButton?: boolean;
  backTo?: string | null; // 戻り先のパスを指定
  showBorder?: boolean; // 下部に区切り線を表示するかどうか
}) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { showConfirm } = useConfirmModal();
  
  const { 
    userData, 
    isAuthenticated, 
    isInitialized,
    logout,
    isLoading
  } = useAuth();

  // キャッシュからdisplayIDを取得
  const [cachedDisplayID, setCachedDisplayID] = useState<string | null>(null);
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cached = getJsonFromStorage<string>(STORAGE_KEYS.cachedDisplayID, '');
      if (cached) {
        setCachedDisplayID(cached);
      }
    }
  }, []);

  // userDataが更新されたらキャッシュも更新
  useEffect(() => {
    if (userData?.displayID) {
      setCachedDisplayID(userData.displayID);
    }
  }, [userData?.displayID]);

  // 表示名を生成（displayIdまたは一時的な表示名のみ）
  const displayName = (() => {
    // 通常の表示ロジック
    if (isAuthenticated && userData?.displayID) {
      return `@${userData.displayID}`;
    }
    if (isAuthenticated && cachedDisplayID) {
      return `@${cachedDisplayID}`;
    }
    if (isAuthenticated && userData?.name) {
      return userData.name;
    }
    return null;
  })();

  // 読み込み中かどうかを判定
  const isDisplayNameLoading = isAuthenticated && isLoading && !displayName;

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      const error = await logout();
      
      if (!error) {
        setIsSettingsOpen(false);
      }
    } catch (_error) {
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleLogoutWithConfirm = async () => {
    const confirmed = await showConfirm({
      title: 'ログアウトしますか？',
      message: '再度ログインが必要になります。続行しますか？',
      confirmText: 'ログアウト',
      cancelText: 'キャンセル',
      variant: 'destructive',
    });

    if (!confirmed) {
      return;
    }

    await handleLogout();
  };



  return (
    <div className="relative flex items-center justify-between px-4 py-2">
      {/* 左側: 戻るボタンまたは設定 */}
      <div className="flex items-center">
        {showBackButton ? (
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-foreground hover:bg-muted"
            onClick={() => {
              if (backTo) {
                router.push(backTo);
              } else {
                // ブラウザの履歴を確認して、適切な戻り先を決定
                if (window.history.length > 1) {
                  router.back();
                } else {
                  // 履歴がない場合はホームに戻る
                  router.push('/home');
                }
              }
            }}
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="sr-only">戻る</span>
          </Button>
        ) : !isInitialized ? (
          // 初期化中は何も表示しない（フラッシュ防止）
          <div className="w-10 h-10"></div>
        ) : isAuthenticated ? (
          <Sheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-foreground hover:bg-muted">
                <Menu className="h-5 w-5" />
                <span className="sr-only">メニュー</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-card [&>button]:text-muted-foreground [&>button]:hover:text-foreground">
              <SheetHeader>
                <SheetTitle className="text-foreground">メニュー</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                <div className="text-sm text-muted-foreground">
                  {isDisplayNameLoading ? (
                    <LoadingSpinner size="sm" inline />
                  ) : (
                    displayName
                  )}
                </div>
                <Separator />
                <div className="space-y-2">
                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/account">
                      <CircleUserRound className="h-5 w-5 mr-2" />
                      アカウント管理
                    </Link>
                  </Button>

                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/privacy">
                      <GlobeLock className="h-5 w-5 mr-2" />
                      プライバシー設定
                    </Link>
                  </Button>


                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/invite">
                      <RectangleEllipsis className="h-5 w-5 mr-2" />
                      特典受け取り
                    </Link>
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/community/discord">
                      <MessageCircle className="h-5 w-5 mr-2" />
                      コミュニティ・サポート
                    </Link>
                  </Button>
                  {userData?.account?.role === 'admin' && (
                    <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" asChild>
                      <Link href="/admin">
                        <Shield className="h-5 w-5 mr-2" />
                        管理者画面
                      </Link>
                    </Button>
                  )}
                  <Separator />
                  <div className="space-y-2">
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/privacy-policy">
                        <FileText className="h-5 w-5 mr-2" />
                        プライバシーポリシー
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/terms">
                        <FileText className="h-5 w-5 mr-2" />
                        利用規約
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/cookies">
                        <FileText className="h-5 w-5 mr-2" />
                        Cookieポリシー
                      </Link>
                    </Button>
                  </div>
                  <Separator />
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" 
                    onClick={handleLogoutWithConfirm}
                    disabled={isLoggingOut}
                  >
                    <LogOut className="h-5 w-5 mr-2" />
                    {isLoggingOut ? 'ログアウト中...' : 'ログアウト'}
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        ) : (
          // 未ログイン時もメニューを表示
          <Sheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-foreground hover:bg-muted">
                <Menu className="h-5 w-5" />
                <span className="sr-only">メニュー</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-card [&>button]:text-muted-foreground [&>button]:hover:text-foreground">
              <SheetHeader>
                <SheetTitle className="text-foreground">メニュー</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                <div className="text-sm text-muted-foreground">
                  ゲストユーザー
                </div>
                <Separator />
                <div className="space-y-2">
                  <Suspense fallback={
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/auth/login">
                        <CircleUserRound className="h-5 w-5 mr-2" />
                        ログイン
                      </Link>
                    </Button>
                  }>
                    <LoginButton pathname={pathname} isMenuButton />
                  </Suspense>

                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/auth/signup">
                      <UserPlus className="h-5 w-5 mr-2" />
                      アカウント作成
                    </Link>
                  </Button>

                  <Separator />

                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/community/discord">
                      <MessageCircle className="h-5 w-5 mr-2" />
                      コミュニティ・サポート
                    </Link>
                  </Button>

                  <Separator />

                  <div className="space-y-2">
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/privacy-policy">
                        <FileText className="h-5 w-5 mr-2" />
                        プライバシーポリシー
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/terms">
                        <FileText className="h-5 w-5 mr-2" />
                        利用規約
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                      <Link href="/cookies">
                        <FileText className="h-5 w-5 mr-2" />
                        Cookieポリシー
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </div>

      {/* 中央: アイコン&サービスロゴ */}
      <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-2">
        <Image
          src="/icon.svg"
          alt="FULLSQ Icon"
          width={24}
          height={24}
          className="w-6 h-6"
        />
        <Image
          src="/fullsq-logo.svg"
          alt="FULLSQ"
          width={80}
            height={20}
          className="h-5 w-auto"
        />
      </div>

      {/* 右側: 通知またはログイン */}
      <div className="flex items-center">
        {!isInitialized || isLoading ? (
          // 初期化中またはローディング中は何も表示しない（フラッシュ防止）
          <div className="w-10 h-10"></div>
        ) : isAuthenticated ? (
          <NotificationBell />
        ) : (
          <Suspense fallback={
            <Button variant="default" size="sm" className="bg-secondary hover:bg-secondary/90 text-secondary-foreground" asChild>
              <Link href="/auth/login">
                ログイン
              </Link>
            </Button>
          }>
            <LoginButton pathname={pathname} />
          </Suspense>
        )}
      </div>
      
      {/* 区切り線（オプション） */}
      {showBorder && <div className="absolute bottom-0 left-0 right-0 border-t border-border" />}
    </div>
  );
}

type HeaderProps = {
  activeTab?: 'participating' | 'history';
  onTabChange?: (tab: 'participating' | 'history') => void;
};

export function HomeHeader({ activeTab: externalActiveTab, onTabChange }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  
  // 現在のパスに基づいてアクティブタブを決定（外部から渡されていない場合）
  const internalActiveTab = pathname.includes('/history') ? 'history' : 'participating';
  const activeTab = externalActiveTab ?? internalActiveTab;

  // タブ変更時のページ遷移
  const handleTabChange = (value: string) => {
    if (onTabChange) {
      onTabChange(value as 'participating' | 'history');
    } else {
      // 外部制御がない場合はページ遷移
      if (value === 'history') {
        router.push('/home/history');
      } else {
        router.push('/home/participating');
      }
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        {/* 上段: 設定、アイコン&サービスロゴ、通知 */}
        <CommonHeader />

      {/* 下段: 参加中、マッチ履歴 */}
      <div className="w-full overflow-x-hidden px-3">
        <TabHeader
          value={activeTab}
          onValueChange={handleTabChange}
          tabs={[
            { id: 'participating', name: '参加中', icon: <Users className="h-5 w-5" /> },
            { id: 'history', name: 'マッチ履歴', icon: <History className="h-5 w-5" /> }
          ]}
        />
      </div>
      
      {/* タブ部分の下の区切り線 */}
      <div className="border-t border-border" />
    </header>
  );
}
