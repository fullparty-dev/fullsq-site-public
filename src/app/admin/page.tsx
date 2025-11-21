'use client';

import { Shield, Users, Gamepad2, Settings, BarChart3, Activity, Wrench, Bell } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';

export default function AdminPage() {
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const router = useRouter();
  const toast = useToast();

  // 管理者権限チェック
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      toast.error('アクセス拒否', '管理者権限が必要です');
      router.push('/home/participating');
    }
  }, [userData, isInitialized, isAuthenticated, toast, router]);

  // 認証状態の初期化を待つ
  if (!isInitialized || (isAuthenticated && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <LoadingSpinner 
              text={!isInitialized ? '認証中...' : 'ユーザー情報取得中...'} 
              inCard 
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (userData?.account?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Shield className="mx-auto h-12 w-12 text-destructive mb-4" />
              <h2 className="text-xl font-semibold mb-2 text-foreground">アクセス拒否</h2>
              <p className="text-muted-foreground">管理者権限が必要です</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const adminMenuItems = [
    {
      title: 'ユーザー操作管理',
      description: 'BAN・削除・承認操作を行います',
      icon: Users,
      href: '/admin/users/actions',
      color: 'text-[hsl(var(--state-error))]',
      bgColor: 'bg-[hsl(var(--state-error-bg))]',
      borderColor: 'border-[hsl(var(--state-error-border))]'
    },
    {
      title: 'ユーザー情報閲覧',
      description: 'ユーザー情報の確認と同期状況チェック',
      icon: Shield,
      href: '/admin/users/info',
      color: 'text-[hsl(var(--state-info))]',
      bgColor: 'bg-[hsl(var(--state-info-bg))]',
      borderColor: 'border-[hsl(var(--state-info-border))]'
    },
    {
      title: 'パーティ管理',
      description: 'パーティの検索と削除を行います',
      icon: Gamepad2,
      href: '/admin/parties',
      color: 'text-[hsl(var(--state-success))]',
      bgColor: 'bg-[hsl(var(--state-success-bg))]',
      borderColor: 'border-[hsl(var(--state-success-border))]'
    },
    {
      title: '通知管理',
      description: '通知の配信状況確認とシステム通知送信',
      icon: Bell,
      href: '/admin/notifications',
      color: 'text-[hsl(var(--state-info))]',
      bgColor: 'bg-[hsl(var(--state-info-bg))]',
      borderColor: 'border-[hsl(var(--state-info-border))]'
    },
    {
      title: '管理者ログ',
      description: '管理者操作の履歴を確認します',
      icon: Activity,
      href: '/admin/logs',
      color: 'text-[hsl(var(--theme-primary))]',
      bgColor: 'bg-[hsl(var(--theme-card-inner))]',
      borderColor: 'border-[hsl(var(--theme-border))]'
    },
    {
      title: 'メンテナンス管理',
      description: 'メンテナンス告知とアクセス制限',
      icon: Wrench,
      href: '/admin/maintenance',
      color: 'text-[hsl(var(--state-warning))]',
      bgColor: 'bg-[hsl(var(--state-warning-bg))]',
      borderColor: 'border-[hsl(var(--state-warning-border))]'
    },
    {
      title: 'システム設定',
      description: 'システムの設定',
      icon: Settings,
      href: '/admin/settings',
      color: 'text-[hsl(var(--system-gray-600))]',
      bgColor: 'bg-[hsl(var(--system-gray-100))]',
      borderColor: 'border-[hsl(var(--system-gray-300))]',
      disabled: true
    },
    {
      title: '統計・レポート',
      description: 'システムの統計情報とレポート',
      icon: BarChart3,
      href: '/admin/reports',
      color: 'text-[hsl(var(--state-warning))]',
      bgColor: 'bg-[hsl(var(--state-warning-bg))]',
      borderColor: 'border-[hsl(var(--state-warning-border))]'
    },
    {
      title: 'アクセス統計',
      description: 'サイト全体のアクセス分析とページ別統計',
      icon: Activity,
      href: '/admin/analytics',
      color: 'text-[hsl(var(--state-info))]',
      bgColor: 'bg-[hsl(var(--state-info-bg))]',
      borderColor: 'border-[hsl(var(--state-info-border))]'
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/home/participating" showBorder={true} />
      </header>
      <div className="pt-16 container mx-auto py-8 px-4">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">管理者画面</h1>
          </div>
          <p className="text-muted-foreground">
            システムの管理とメンテナンスを行います
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {adminMenuItems.map((item, _index) => {
            const IconComponent = item.icon;
            return (
              <Card 
                key={item.href} 
                className={`hover:shadow-md transition-shadow cursor-pointer ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={() => !item.disabled && router.push(item.href)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className={`p-3 rounded-lg ${item.bgColor} ${item.borderColor} border`}>
                      <IconComponent className={`h-6 w-6 ${item.color}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {item.description}
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm"
                        disabled={item.disabled}
                        className="w-full"
                      >
                        {item.disabled ? '準備中' : '開く'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

      </div>
    </div>
  );
}
