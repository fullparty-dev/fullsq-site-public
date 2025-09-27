'use client';

import { useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Shield, Users, Gamepad2, Settings, BarChart3, Activity } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { CommonHeader } from '@/components/home/HomeHeader';

export default function AdminPage() {
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  // 管理者権限チェック
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      toast.error('アクセス拒否', '管理者権限が必要です');
      window.location.href = '/home/participating';
    }
  }, [userData, isInitialized, isAuthenticated, toast]);

  // 認証状態の初期化を待つ
  if (!isInitialized || (isAuthenticated && userData === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <h2 className="text-xl font-semibold mb-2 text-foreground">
                {!isInitialized ? '認証中...' : 'ユーザー情報取得中...'}
              </h2>
              <p className="text-muted-foreground">
                {!isInitialized ? '認証状態を確認しています' : 'ユーザー情報を読み込んでいます'}
              </p>
            </div>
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
      title: 'ユーザー管理',
      description: 'アカウントの管理と削除を行います',
      icon: Users,
      href: '/admin/users',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    {
      title: 'パーティ管理',
      description: 'パーティの検索と削除を行います',
      icon: Gamepad2,
      href: '/admin/parties',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    {
      title: '管理者ログ',
      description: '管理者操作の履歴を確認します',
      icon: Activity,
      href: '/admin/logs',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200'
    },
    {
      title: 'システム設定',
      description: 'システムの設定とメンテナンス',
      icon: Settings,
      href: '/admin/settings',
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      disabled: true
    },
    {
      title: '統計・レポート',
      description: 'システムの統計情報とレポート',
      icon: BarChart3,
      href: '/admin/reports',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200',
      disabled: true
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
          {adminMenuItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <Card 
                key={index} 
                className={`hover:shadow-md transition-shadow cursor-pointer ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={() => !item.disabled && (window.location.href = item.href)}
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

        {/* 管理者情報 */}
        <div className="mt-12">
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold text-lg mb-4">管理者情報</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">管理者ID:</span>
                  <span className="ml-2 font-medium">@{userData?.displayID}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">名前:</span>
                  <span className="ml-2 font-medium">{userData?.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">ロール:</span>
                  <span className="ml-2 font-medium text-primary">{userData?.account?.role}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">最終ログイン:</span>
                  <span className="ml-2 font-medium">
                    {userData?.account?.lastLoginAt 
                      ? new Date(userData.account.lastLoginAt).toLocaleDateString('ja-JP')
                      : '未記録'
                    }
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 注意事項 */}
        <div className="mt-8">
          <Card className="border-[hsl(var(--state-warning-border))] bg-[hsl(var(--state-warning-bg))]">
            <CardContent className="p-6">
              <h3 className="font-semibold text-[hsl(var(--state-warning-dark))] mb-2">
                ⚠️ 管理者操作について
              </h3>
              <ul className="text-sm text-[hsl(var(--state-warning))] space-y-1">
                <li>• すべての操作はログに記録されます</li>
                <li>• 削除操作は取り消せません</li>
                <li>• 操作前に必ず内容を確認してください</li>
                <li>• 不明な点がある場合は開発チームに確認してください</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
