'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/hooks/useAuth';
import { Users, History, Bell, Menu, LogIn, CircleUserRound, GlobeLock, LogOut, BellPlus, FileText, RectangleEllipsis, Shield, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import Image from 'next/image';

// 共通のヘッダー部分（メニュー、ロゴ、通知）
export function CommonHeader({ showBackButton = false }: { showBackButton?: boolean }) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  
  const { 
    userData, 
    isAuthenticated, 
    isInitialized,
    logout 
  } = useAuth();

  // 表示名を生成（displayIdまたは一時的な表示名のみ）
  const displayName = isAuthenticated && userData?.displayID 
    ? `@${userData.displayID}` 
    : isAuthenticated && userData?.name
    ? userData.name
    : isAuthenticated
    ? 'ユーザー' // メールアドレスは表示しない
    : null;

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      const error = await logout();
      
      if (!error) {
        setIsSettingsOpen(false);
      }
    } catch (error) {
      console.error('CommonHeader: ログアウト処理エラー:', error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="flex items-center justify-between px-4 py-2">
      {/* 左側: 戻るボタンまたは設定/ログイン */}
      <div className="flex items-center">
        {showBackButton ? (
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-foreground hover:bg-accent"
            onClick={() => router.back()}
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
              <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground hover:bg-accent">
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
                  {displayName}
                </div>
                <Separator />
                <div className="space-y-2">
                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/account">
                      <CircleUserRound className="h-4 w-4 mr-2" />
                      アカウント管理
                    </Link>
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/notifications">
                      <BellPlus className="h-4 w-4 mr-2" />
                      通知設定
                    </Link>
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/privacy">
                      <GlobeLock className="h-4 w-4 mr-2" />
                      プライバシー設定
                    </Link>
                  </Button>

                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/">
                      <FileText className="h-4 w-4 mr-2" />
                      LPに移動
                    </Link>
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-foreground hover:text-foreground hover:bg-accent" asChild>
                    <Link href="/invite">
                      <RectangleEllipsis className="h-4 w-4 mr-2" />
                      友達紹介
                    </Link>
                  </Button>
                  {userData?.account?.role === 'admin' && (
                    <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" asChild>
                      <Link href="/admin/users">
                        <Shield className="h-4 w-4 mr-2" />
                        管理者画面
                      </Link>
                    </Button>
                  )}
                  <Separator />
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" 
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    {isLoggingOut ? 'ログアウト中...' : 'ログアウト'}
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        ) : (
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground hover:bg-accent" asChild>
            <Link href="/auth/login">
              <LogIn className="h-5 w-5" />
              <span className="sr-only">ログイン</span>
            </Link>
          </Button>
        )}
      </div>

      {/* 中央: アイコン&サービスロゴ */}
      <div className="flex items-center gap-2">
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

      {/* 右側: 通知 */}
      <div className="flex items-center">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground hover:bg-accent">
              <Bell className="h-5 w-5" />
              <span className="sr-only">通知</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="bg-card [&>button]:text-muted-foreground [&>button]:hover:text-foreground">
            <SheetHeader>
              <SheetTitle className="text-foreground">通知</SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="h-16 w-16 mx-auto mb-6 opacity-50" />
                <h2 className="text-xl font-semibold mb-4 text-foreground">通知</h2>
                <p className="mb-8 max-w-md mx-auto">
                  通知がありません
                </p>
                <p className="text-sm">
                  新しい通知があるとここに表示されます
                </p>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

type HeaderProps = {
  activeTab?: 'participating' | 'history';
  onTabChange?: (tab: 'participating' | 'history') => void;
};

export function HomeHeader({ activeTab: externalActiveTab, onTabChange }: HeaderProps) {
  // 現在のパスに基づいてアクティブタブを決定（外部から渡されていない場合）
  const internalActiveTab = 'participating';
  const activeTab = externalActiveTab ?? internalActiveTab;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card">
      {/* 上段: 設定、アイコン&サービスロゴ、通知 */}
      <CommonHeader />

      {/* 下段: 参加中、マッチ履歴 */}
      <div className="w-full overflow-x-hidden">
                  <Tabs
            value={activeTab}
            onValueChange={(value) => {
              if (onTabChange) {
                onTabChange(value as 'participating' | 'history');
              } else {
                // 外部制御がない場合は何もしない（タブ切り替えのみ）
              }
            }}
            className="w-full"
          >
          <TabsList className="flex w-full border-b border-border bg-transparent rounded-none p-0 overflow-x-hidden max-w-full overflow-y-hidden">
            <TabsTrigger 
              value="participating" 
              className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none bg-transparent border-b-[6px] border-transparent data-[state=active]:border-secondary data-[state=active]:text-secondary truncate"
            >
              <div className="flex items-center gap-1.5 justify-center">
                <Users className="h-3.5 w-3.5" />
                参加中
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="history" 
              className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none bg-transparent border-b-[6px] border-transparent data-[state=active]:border-secondary data-[state=active]:text-secondary truncate"
            >
              <div className="flex items-center gap-1.5 justify-center">
                <History className="h-3.5 w-3.5" />
                マッチ履歴
              </div>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </header>
  );
}
