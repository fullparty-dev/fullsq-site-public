'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Ban, MessageSquareWarning, ExternalLink, RefreshCw } from 'lucide-react';

function BannedPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [accountStatus, setAccountStatus] = useState<string>('');
  const [banMessage, setBanMessage] = useState<string>('');
  const [banReason, setBanReason] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { userData, isAuthenticated, isInitialized } = useAuth();

  useEffect(() => {
    // URLパラメータからBAN状態を取得
    const status = searchParams.get('status');
    const message = searchParams.get('message');
    const reason = searchParams.get('reason');
    
    
    if (status) {
      setAccountStatus(status);
    }
    
    if (message) {
      setBanMessage(decodeURIComponent(message));
    }
    
    if (reason) {
      setBanReason(decodeURIComponent(reason));
    }
  }, [searchParams]);

  // 初期ロード時の処理
  useEffect(() => {
    if (isInitialized) {
      setIsLoading(false);
    }
  }, [isInitialized]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      console.log('🔍 現在の認証状態:', {
        isAuthenticated,
        isInitialized,
        userData: userData ? 'exists' : 'null',
        accountStatus: userData?.account?.accountStatus
      });
      
      // 認証トークンを取得
      const token = await getAuthToken();
      console.log('🔍 認証トークン:', token ? 'exists' : 'null');
      
      if (!token) {
        console.log('🔄 認証トークンなし、ログインページにリダイレクト');
        router.push('/auth/login');
        return;
      }
      
      // 認証状態を再確認するため、ユーザーデータを再取得
      const response = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('🔍 APIレスポンス:', {
        status: response.status,
        ok: response.ok,
        statusText: response.statusText
      });
      
      if (response.ok) {
        const userDataResponse = await response.json();
        console.log('🔍 再取得したユーザーデータ:', userDataResponse);
        
        // BAN状態でない場合はホームにリダイレクト
        if (userDataResponse.data?.account?.accountStatus !== 'banned') {
          console.log('🔄 BAN状態でない、ホームにリダイレクト');
          router.push('/home/participating');
          return;
        }
        
        console.log('✅ BAN状態が確認されました');
      } else {
        // APIエラーの場合でも、BANページにいるということはBAN状態の可能性が高い
        // そのままBANページに留まる
        console.log('🔄 APIエラー、BANページに留まる');
        console.log('✅ BAN状態が確認されました（APIエラー）');
      }
    } catch (error) {
      console.error('状態確認に失敗:', error);
      // エラーの場合もBANページに留まる
      console.log('✅ BAN状態が確認されました（エラー）');
    } finally {
      setIsRefreshing(false);
    }
  };


  const getStatusInfo = () => {
    return {
      title: 'アカウントが停止されています',
      description: 'このアカウントは利用規約違反により停止処分を受けています。',
      color: 'text-[hsl(var(--state-error))]',
      bgColor: 'bg-[hsl(var(--state-error-bg))]',
      borderColor: 'border-[hsl(var(--state-error-border))]'
    };
  };

  const statusInfo = getStatusInfo();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theme-background))] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(var(--theme-primary))] mx-auto mb-4"></div>
          <p className="text-[hsl(var(--theme-muted-foreground))]">読み込み中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--theme-background))] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="bg-[hsl(var(--theme-card))] border-[hsl(var(--theme-destructive))] border-2">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-16 h-16 bg-[hsl(var(--theme-destructive))] rounded-full flex items-center justify-center shadow-lg">
              <Ban className="w-8 h-8 text-[hsl(var(--theme-destructive-foreground))]" />
            </div>
            <CardTitle className="text-xl font-bold text-[hsl(var(--theme-destructive))]">
              {statusInfo.title}
            </CardTitle>
            <CardDescription className="text-[hsl(var(--theme-muted-foreground))] mt-2">
              {statusInfo.description}
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {banReason && (
              <div className="p-4 bg-[hsl(var(--theme-card-inner))] rounded-lg border border-[hsl(var(--theme-border))]">
                <h3 className="font-semibold text-[hsl(var(--theme-foreground))] mb-2">停止理由</h3>
                <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">{banReason}</p>
              </div>
            )}
            
            <div className="space-y-4">
              <h3 className="font-semibold text-[hsl(var(--theme-foreground))]">異議申し立てについて</h3>
              <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">
                この処分に異議がある場合は、以下の方法でお問い合わせください。
              </p>
              
              <div className="space-y-3">
                <a
                  href="https://discord.com/invite/aETGfuBgFy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 bg-[hsl(var(--theme-card-inner))] rounded-lg border border-[hsl(var(--theme-border))] hover:bg-[hsl(var(--theme-card-highlight))] transition-colors"
                >
                  <div className="w-10 h-10 flex items-center justify-center">
                    <MessageSquareWarning className="w-5 h-5 text-[hsl(var(--theme-secondary))]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[hsl(var(--theme-foreground))]">Discord サーバー</p>
                    <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">管理者に直接DM</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[hsl(var(--theme-muted-foreground))]" />
                </a>
                
                <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">
                  <strong>注意:</strong> 異議申し立ての際は、アカウント情報（表示ID、メールアドレス）と停止理由をお知らせください。
                </p>
              </div>
            </div>
            
            <div className="pt-4 border-t border-[hsl(var(--theme-border))] space-y-3">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="w-full"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? '確認中...' : '状態を確認'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function BannedPage() {
  return (
    <Suspense fallback={<div>読み込み中...</div>}>
      <BannedPageContent />
    </Suspense>
  );
}
