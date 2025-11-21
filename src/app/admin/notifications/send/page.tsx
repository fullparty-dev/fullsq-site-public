'use client';

import { Bell, Shield, ArrowLeft, Send, Users, User, UserPlus } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { NotificationPriority } from '@/types/schema';

type TargetType = 'all' | 'individual' | 'batch';

export default function AdminNotificationSendPage() {
  const router = useRouter();
  const [targetType, setTargetType] = useState<TargetType>('all');
  const [targetUserId, setTargetUserId] = useState('');
  const [targetUserIds, setTargetUserIds] = useState('');
  const [type, setType] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [priority, setPriority] = useState<NotificationPriority>(NotificationPriority.NORMAL);
  const [category, setCategory] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [reason, setReason] = useState('');
  const [sending, setSending] = useState(false);
  const { userData, isInitialized, isAuthenticated } = useAuth();
  const toast = useToast();

  // 認証状態の確認と管理者権限チェック
  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
  }, [isInitialized, userData, isAuthenticated]);

  const getAuthToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const handleSend = async () => {
    // バリデーション
    if (!type.trim()) {
      toast.error('エラー', '通知タイプを入力してください');
      return;
    }
    if (!title.trim()) {
      toast.error('エラー', 'タイトルを入力してください');
      return;
    }
    if (!body.trim()) {
      toast.error('エラー', '本文を入力してください');
      return;
    }

    if (targetType === 'individual' && !targetUserId.trim()) {
      toast.error('エラー', '送信先ユーザーIDを入力してください');
      return;
    }

    if (targetType === 'batch') {
      const userIds = targetUserIds.split('\n').map(id => id.trim()).filter(Boolean);
      if (userIds.length === 0) {
        toast.error('エラー', '送信先ユーザーIDを入力してください（1行に1つずつ）');
        return;
      }
    }

    try {
      setSending(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const requestBody: {
        type: string;
        title: string;
        body: string;
        linkUrl?: string;
        priority: NotificationPriority;
        category?: string;
        expiresAt?: string;
        reason?: string;
        targetUserId?: string;
        targetUserIds?: string[];
      } = {
        type: type.trim(),
        title: title.trim(),
        body: body.trim(),
        priority,
        ...(linkUrl.trim() && { linkUrl: linkUrl.trim() }),
        ...(category.trim() && { category: category.trim() }),
        ...(expiresAt && { expiresAt }),
        ...(reason.trim() && { reason: reason.trim() })
      };

      if (targetType === 'individual') {
        requestBody.targetUserId = targetUserId.trim();
      } else if (targetType === 'batch') {
        requestBody.targetUserIds = targetUserIds.split('\n').map(id => id.trim()).filter(Boolean);
      }

      const response = await fetch('/api/admin/notifications/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('成功', data.message || '通知を送信しました');
        // フォームをリセット
        setType('');
        setTitle('');
        setBody('');
        setLinkUrl('');
        setCategory('');
        setExpiresAt('');
        setReason('');
        setTargetUserId('');
        setTargetUserIds('');
        // 管理者ログページへのリンクを表示
        setTimeout(() => {
          if (confirm('管理者ログを確認しますか？')) {
            router.push('/admin/logs');
          }
        }, 1000);
      } else {
        toast.error('エラー', data.error || '通知の送信に失敗しました');
      }
    } catch (_error) {
      toast.error('エラー', '通知の送信に失敗しました');
    } finally {
      setSending(false);
    }
  };

  const getPriorityLabel = (p: NotificationPriority) => {
    switch (p) {
      case NotificationPriority.LOW: return '低';
      case NotificationPriority.NORMAL: return '通常';
      case NotificationPriority.HIGH: return '高';
      case NotificationPriority.URGENT: return '緊急';
      default: return '通常';
    }
  };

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
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-semibold mb-2 text-foreground">アクセス拒否</h2>
          <p className="text-muted-foreground">管理者権限が必要です</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/admin/notifications" showBorder={true} />
      </header>
      <div className="pt-16 container mx-auto py-8 px-4 max-w-4xl">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/admin/notifications')}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              戻る
            </Button>
            <Bell className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">システム通知送信</h1>
          </div>
          <p className="text-muted-foreground">
            全ユーザーまたは特定のユーザーに通知を送信できます
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-6">
            {/* 送信先選択 */}
            <div className="space-y-4">
              <Label className="text-lg font-semibold">送信先</Label>
              <Select value={targetType} onValueChange={(value) => setTargetType(value as TargetType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全ユーザー</SelectItem>
                  <SelectItem value="individual">個別送信</SelectItem>
                  <SelectItem value="batch">バッチ送信</SelectItem>
                </SelectContent>
              </Select>
              
              {targetType === 'all' && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">全ユーザーに送信</div>
                      <div className="text-sm text-muted-foreground">BANされていない全ユーザーに通知を送信します</div>
                    </div>
                  </div>
                </div>
              )}
              
              {targetType === 'individual' && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center space-x-2 mb-3">
                    <User className="h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">個別送信</div>
                      <div className="text-sm text-muted-foreground">特定のユーザー1名に通知を送信します</div>
                    </div>
                  </div>
                </div>
              )}
              
              {targetType === 'batch' && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center space-x-2 mb-3">
                    <UserPlus className="h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">バッチ送信</div>
                      <div className="text-sm text-muted-foreground">複数のユーザーに通知を送信します（1行に1つずつユーザーIDを入力）</div>
                    </div>
                  </div>
                </div>
              )}

              {targetType === 'individual' && (
                <div className="ml-6">
                  <Label htmlFor="targetUserId">送信先ユーザーID</Label>
                  <Input
                    id="targetUserId"
                    placeholder="ユーザーIDを入力"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                  />
                </div>
              )}

              {targetType === 'batch' && (
                <div className="ml-6">
                  <Label htmlFor="targetUserIds">送信先ユーザーID（1行に1つずつ）</Label>
                  <Textarea
                    id="targetUserIds"
                    placeholder="ユーザーIDを1行に1つずつ入力&#10;例：&#10;user-id-1&#10;user-id-2&#10;user-id-3"
                    value={targetUserIds}
                    onChange={(e) => setTargetUserIds(e.target.value)}
                    rows={5}
                  />
                </div>
              )}
            </div>

            {/* 通知内容 */}
            <div className="space-y-4">
              <Label className="text-lg font-semibold">通知内容</Label>
              
              <div>
                <Label htmlFor="type">通知タイプ *</Label>
                <Input
                  id="type"
                  placeholder="例: system_announcement, maintenance, etc."
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="title">タイトル *</Label>
                <Input
                  id="title"
                  placeholder="通知のタイトル"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="body">本文 *</Label>
                <Textarea
                  id="body"
                  placeholder="通知の本文"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={5}
                />
              </div>

              <div>
                <Label htmlFor="linkUrl">リンクURL（オプション）</Label>
                <Input
                  id="linkUrl"
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                />
              </div>
            </div>

            {/* オプション設定 */}
            <div className="space-y-4">
              <Label className="text-lg font-semibold">オプション設定</Label>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priority">優先度</Label>
                  <Select
                    value={priority.toString()}
                    onValueChange={(value) => setPriority(parseInt(value) as NotificationPriority)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NotificationPriority.LOW.toString()}>
                        {getPriorityLabel(NotificationPriority.LOW)}
                      </SelectItem>
                      <SelectItem value={NotificationPriority.NORMAL.toString()}>
                        {getPriorityLabel(NotificationPriority.NORMAL)}
                      </SelectItem>
                      <SelectItem value={NotificationPriority.HIGH.toString()}>
                        {getPriorityLabel(NotificationPriority.HIGH)}
                      </SelectItem>
                      <SelectItem value={NotificationPriority.URGENT.toString()}>
                        {getPriorityLabel(NotificationPriority.URGENT)}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="category">カテゴリ（オプション）</Label>
                  <Input
                    id="category"
                    placeholder="例: announcement, update, etc."
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="expiresAt">有効期限（オプション）</Label>
                <Input
                  id="expiresAt"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="reason">送信理由（オプション、AdminLogに記録されます）</Label>
                <Textarea
                  id="reason"
                  placeholder="この通知を送信する理由"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                />
              </div>
            </div>

            {/* 送信ボタン */}
            <div className="flex justify-end space-x-4 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => router.push('/admin/notifications')}
                disabled={sending}
              >
                キャンセル
              </Button>
              <Button
                onClick={handleSend}
                disabled={sending}
                className="flex items-center space-x-2"
              >
                {sending ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>送信中...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>送信</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

