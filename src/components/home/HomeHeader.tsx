'use client';

import { useState } from 'react';
import Link from 'next/link';

import { useAuth } from '@/hooks/useAuth';
import { Settings, Users, History, Bell, Menu, LogIn, CircleUserRound, GlobeLock, LogOut, BellPlus, FileText, RectangleEllipsis } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import Image from 'next/image';

type HeaderProps = {
  activeTab?: 'participating' | 'history';
  onTabChange?: (tab: 'participating' | 'history') => void;
};

export function HomeHeader({ activeTab: externalActiveTab, onTabChange }: HeaderProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  
  const { 
    userData, 
    isAuthenticated, 
    isInitialized,
    logout 
  } = useAuth();

  // 現在のパスに基づいてアクティブタブを決定（外部から渡されていない場合）
  const internalActiveTab = 'participating';
  const activeTab = externalActiveTab ?? internalActiveTab;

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
      console.log('HomeHeader: ログアウト開始');
      const error = await logout();
      console.log('HomeHeader: ログアウト結果:', error);
      
      if (!error) {
        setIsSettingsOpen(false);
        console.log('HomeHeader: ログアウト成功、メニューを閉じる');
        // ログアウト成功時は自動的にリダイレクトされる（useAuthフック内で処理）
      } else {
        console.error('HomeHeader: ログアウトエラー:', error);
        console.error('HomeHeader: エラーの詳細:', {
          message: error.message,
          code: error.code,
          fullError: error
        });
      }
    } catch (error) {
      console.error('HomeHeader: ログアウト処理エラー:', error);
      console.error('HomeHeader: キャッチしたエラーの詳細:', {
        name: (error as Error)?.name,
        message: (error as Error)?.message,
        stack: (error as Error)?.stack
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      {/* 上段: 設定、アイコン&サービスロゴ、通知 */}
      <div className="flex items-center justify-between px-4 py-2">
        {/* 左側: 設定/ログイン */}
        <div className="flex items-center">
          {!isInitialized ? (
            // 初期化中は何も表示しない（フラッシュ防止）
            <div className="w-10 h-10"></div>
          ) : isAuthenticated ? (
            <Sheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-gray-600 hover:text-gray-900 hover:bg-gray-100">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">メニュー</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="bg-white [&>button]:text-gray-600 [&>button]:hover:text-gray-900">
                <SheetHeader>
                  <SheetTitle className="text-gray-900">メニュー</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  <div className="text-sm text-gray-600">
                    {displayName}
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-100" asChild>
                      <Link href="/profile/me">
                        <CircleUserRound className="h-4 w-4 mr-2" />
                        アカウント
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-100" asChild>
                      <Link href="/notifications">
                        <BellPlus className="h-4 w-4 mr-2" />
                        通知設定
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-100" asChild>
                      <Link href="/settings">
                        <GlobeLock className="h-4 w-4 mr-2" />
                        プライバシー
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-100">
                      <Settings className="h-4 w-4 mr-2" />
                      アクセシビリティ
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-100" asChild>
                      <Link href="/terms">
                        <FileText className="h-4 w-4 mr-2" />
                        利用規約
                      </Link>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-100" asChild>
                      <Link href="/invite">
                        <RectangleEllipsis className="h-4 w-4 mr-2" />
                        友達紹介
                      </Link>
                    </Button>
                    <Separator />
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50" 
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
            <Button variant="ghost" size="icon" className="text-gray-600 hover:text-gray-900 hover:bg-gray-100" asChild>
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
            className="w-6 h-6 filter brightness-0"
          />
          <Image
            src="/fullsq-logo.svg"
            alt="FULLSQ"
            width={80}
            height={20}
            className="h-5 w-auto filter brightness-0"
          />
        </div>

        {/* 右側: 通知 */}
        <div className="flex items-center">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-gray-600 hover:text-gray-900 hover:bg-gray-100">
                <Bell className="h-5 w-5" />
                <span className="sr-only">通知</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-white [&>button]:text-gray-600 [&>button]:hover:text-gray-900">
              <SheetHeader>
                <SheetTitle className="text-gray-900">通知</SheetTitle>
              </SheetHeader>
              <div className="mt-6">
                <div className="text-center py-12 text-gray-500">
                  <Bell className="h-16 w-16 mx-auto mb-6 opacity-50" />
                  <h2 className="text-xl font-semibold mb-4 text-gray-900">通知</h2>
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
          <TabsList className="flex w-full border-b border-gray-200 bg-transparent rounded-none p-0 overflow-x-hidden max-w-full overflow-y-hidden">
            <TabsTrigger 
              value="participating" 
              className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none bg-transparent border-b-[6px] border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 truncate"
            >
              <div className="flex items-center gap-1.5 justify-center">
                <Users className="h-3.5 w-3.5" />
                参加中
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="history" 
              className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none bg-transparent border-b-[6px] border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 truncate"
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
