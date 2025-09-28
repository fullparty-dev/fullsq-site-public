'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wrench, Clock, MessageSquareWarning, ExternalLink, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';

interface MaintenanceInfo {
  isMaintenance: boolean;
  isAnnouncement: boolean;
  status?: string;
  startAt?: string;
  endAt?: string;
  message?: string;
}

function MaintenancePageContent() {
  const router = useRouter();
  const [maintenanceInfo, setMaintenanceInfo] = useState<MaintenanceInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchMaintenanceInfo = async () => {
    try {
      const response = await fetch('/api/maintenance');
      if (response.ok) {
        const responseData = await response.json();
        console.log('🔍 メンテナンス情報:', responseData);
        setMaintenanceInfo(responseData.data);
      }
    } catch (error) {
      console.error('メンテナンス情報の取得に失敗:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMaintenanceInfo();
  }, []);

  const handleRefresh = async () => {
    console.log('🔄 状態確認ボタンがクリックされました');
    setIsRefreshing(true);
    try {
      console.log('📡 APIリクエストを送信中...');
      const response = await fetch('/api/maintenance');
      console.log('📡 APIレスポンス:', response.status, response.statusText);
      
      if (response.ok) {
        const responseData = await response.json();
        console.log('📡 APIレスポンスデータ:', responseData);
        
        // メンテナンスが無効な場合はホームにリダイレクト
        if (!responseData.data || !responseData.data.isMaintenance) {
          console.log('🔄 メンテナンスが無効、ホームにリダイレクト');
          console.log('🔄 リダイレクト前の現在のURL:', window.location.href);
          // ページを完全にリロードしてからリダイレクト
          window.location.href = '/home/participating';
          return;
        }
        
        setMaintenanceInfo(responseData.data);
        console.log('✅ メンテナンス情報を更新しました');
      } else {
        console.error('❌ APIレスポンスエラー:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('❌ メンテナンス情報の取得に失敗:', error);
    } finally {
      setIsRefreshing(false);
      console.log('🔄 リフレッシュ完了');
    }
  };


  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'yyyy年MM月dd日 HH:mm', { locale: ja });
    } catch (error) {
      return dateString;
    }
  };

  const getStatusInfo = () => {
    if (!maintenanceInfo) {
      return {
        title: 'アクセス制限中',
        subtitle: null,
        description: 'サービスへのアクセスが一時的に制限されています。',
        color: 'text-[hsl(var(--theme-warning))]',
        bgColor: 'bg-[hsl(var(--theme-warning-bg))]',
        borderColor: 'border-[hsl(var(--theme-warning-border))]'
      };
    }

    // 告知が無効の場合はシンプルなアクセス制限メッセージのみ
    if (!maintenanceInfo.isAnnouncement) {
      return {
        title: 'アクセス制限中',
        subtitle: null,
        description: 'サービスへのアクセスが一時的に制限されています。',
        color: 'text-[hsl(var(--theme-warning))]',
        bgColor: 'bg-[hsl(var(--theme-warning-bg))]',
        borderColor: 'border-[hsl(var(--theme-warning-border))]'
      };
    }

    // 告知が有効な場合のみ詳細なメンテナンス情報を表示
    switch (maintenanceInfo.status) {
      case 'emergency':
        return {
          title: 'アクセス制限中',
          subtitle: '緊急メンテナンス中',
          description: '緊急メンテナンスを実施中です。',
          color: 'text-[hsl(var(--theme-warning))]',
          bgColor: 'bg-[hsl(var(--theme-warning-bg))]',
          borderColor: 'border-[hsl(var(--theme-warning-border))]'
        };
      case 'scheduled':
        return {
          title: 'アクセス制限中',
          subtitle: 'メンテナンス予定',
          description: 'メンテナンスが予定されています。',
          color: 'text-[hsl(var(--theme-warning))]',
          bgColor: 'bg-[hsl(var(--theme-warning-bg))]',
          borderColor: 'border-[hsl(var(--theme-warning-border))]'
        };
      case 'active':
        return {
          title: 'アクセス制限中',
          subtitle: 'メンテナンス中',
          description: 'サービスは現在メンテナンス中です。',
          color: 'text-[hsl(var(--theme-warning))]',
          bgColor: 'bg-[hsl(var(--theme-warning-bg))]',
          borderColor: 'border-[hsl(var(--theme-warning-border))]'
        };
      default:
        return {
          title: 'アクセス制限中',
          subtitle: 'メンテナンス中',
          description: 'サービスは現在メンテナンス中です。',
          color: 'text-[hsl(var(--theme-warning))]',
          bgColor: 'bg-[hsl(var(--theme-warning-bg))]',
          borderColor: 'border-[hsl(var(--theme-warning-border))]'
        };
    }
  };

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

  const statusInfo = getStatusInfo();

  return (
    <div className="min-h-screen bg-[hsl(var(--theme-background))] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="bg-[hsl(var(--theme-card))] border-2" style={{ borderColor: `hsl(var(--theme-warning))` }}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-16 h-16 bg-[hsl(var(--theme-warning))] rounded-full flex items-center justify-center shadow-lg">
              <Wrench className="w-8 h-8 text-[hsl(var(--theme-warning-foreground))]" />
            </div>
            <CardTitle className="text-xl font-bold" style={{ color: `hsl(var(--theme-warning))` }}>
              {statusInfo.title}
            </CardTitle>
            {statusInfo.subtitle && (
              <div className="text-lg font-semibold mt-1" style={{ color: `hsl(var(--theme-warning))` }}>
                {statusInfo.subtitle}
              </div>
            )}
            <CardDescription className="text-[hsl(var(--theme-muted-foreground))] mt-2">
              {statusInfo.description}
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* 告知が有効な場合のみ詳細なメンテナンス情報を表示 */}
            {maintenanceInfo?.isAnnouncement && (
              <>
                {maintenanceInfo?.startAt && maintenanceInfo?.endAt && maintenanceInfo.status === 'scheduled' && (
                  <div className="p-4 bg-[hsl(var(--theme-card-inner))] rounded-lg border border-[hsl(var(--theme-border))]">
                    <h3 className="font-semibold text-[hsl(var(--theme-foreground))] mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      メンテナンス時間
                    </h3>
                    <div className="space-y-1 text-sm text-[hsl(var(--theme-muted-foreground))]">
                      <p>開始: {formatDateTime(maintenanceInfo.startAt)}</p>
                      <p>終了: {formatDateTime(maintenanceInfo.endAt)}</p>
                    </div>
                  </div>
                )}

                {maintenanceInfo?.endAt && maintenanceInfo.status === 'active' && (
                  <div className="p-4 bg-[hsl(var(--theme-card-inner))] rounded-lg border border-[hsl(var(--theme-border))]">
                    <h3 className="font-semibold text-[hsl(var(--theme-foreground))] mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      終了予定
                    </h3>
                    <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">
                      {formatDateTime(maintenanceInfo.endAt)}
                    </p>
                  </div>
                )}

                {maintenanceInfo?.message && (
                  <div className="p-4 bg-[hsl(var(--theme-card-inner))] rounded-lg border border-[hsl(var(--theme-border))]">
                    <h3 className="font-semibold text-[hsl(var(--theme-foreground))] mb-2">メッセージ</h3>
                    <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">{maintenanceInfo.message}</p>
                  </div>
                )}
              </>
            )}
            
            <div className="space-y-4">
              <h3 className="font-semibold text-[hsl(var(--theme-foreground))]">お問い合わせについて</h3>
              <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">
                メンテナンスに関するお問い合わせは、以下の方法でお願いします。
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
                    <p className="text-sm text-[hsl(var(--theme-muted-foreground))]">最新情報を確認</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[hsl(var(--theme-muted-foreground))]" />
                </a>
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

export default function MaintenancePage() {
  return (
    <Suspense fallback={<div>読み込み中...</div>}>
      <MaintenancePageContent />
    </Suspense>
  );
}