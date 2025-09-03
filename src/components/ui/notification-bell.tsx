'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bell, LogIn, LogOut, Users, MessageCircle, UserPlus, Settings, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { getAuthToken } from '@/lib/auth';
import { Notification } from '@/types/schema';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const toast = useToast();

  // 未読通知数を取得
  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const response = await fetch('/api/notifications/unread-count', {
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.unreadCount);
      }
    } catch (error) {
      console.error('未読数取得エラー:', error);
    }
  }, [isAuthenticated]);

  // 最近の通知を取得
  const fetchRecentNotifications = async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    try {
      const response = await fetch('/api/notifications?limit=10', {
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setRecentNotifications(data.notifications);
      }
    } catch (error) {
      console.error('通知取得エラー:', error);
    } finally {
      setLoading(false);
    }
  };

  // 通知を既読にする
  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (response.ok) {
        setRecentNotifications(prev => 
          prev.map(notification => 
            notification.id === notificationId 
              ? { ...notification, isRead: true }
              : notification
          )
        );
        fetchUnreadCount(); // 未読数を更新
      }
    } catch (error) {
      console.error('既読処理エラー:', error);
    }
  };

  // 全ての通知を既読にする
  const markAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications/mark-all-read', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (response.ok) {
        // ローカル状態を更新
        setRecentNotifications(prev => 
          prev.map(notification => ({ ...notification, isRead: true }))
        );
        // 未読数を0にリセット
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('全既読処理エラー:', error);
    }
  };

  // 通知を一括削除
  const bulkDeleteNotifications = async () => {
    try {
      setIsDeleting(true);
      
      const response = await fetch('/api/notifications/bulk-delete', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ type: 'all' })
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('削除完了', result.message);
        setRecentNotifications([]);
        setUnreadCount(0);
        setIsDeleteDialogOpen(false);
      } else {
        const error = await response.json();
        toast.error('削除失敗', error.error || '通知の削除に失敗しました');
      }
    } catch (error) {
      console.error('一括削除エラー:', error);
      toast.error('削除失敗', '通知の削除に失敗しました');
    } finally {
      setIsDeleting(false);
    }
  };

  // 通知タイプに応じたアイコンを取得
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'party_member_joined':
        return <LogIn className="h-5 w-5" />;
      case 'party_member_left':
        return <LogOut className="h-5 w-5" />;
      case 'party_established':
      case 'party_started':
      case 'party_ended':
        return <Users className="h-5 w-5" />;
      case 'dm_received':
      case 'party_chat_message':
      case 'chat_mention':
        return <MessageCircle className="h-5 w-5" />;
      case 'friend_request':
      case 'friend_request_accepted':
      case 'user_followed':
        return <UserPlus className="h-5 w-5" />;
      case 'system_announcement':
      case 'maintenance_notice':
      case 'feature_update':
        return <Settings className="h-5 w-5" />;
      default:
        return <Bell className="h-5 w-5" />;
    }
  };

  // 通知本文をレンダリング（ユーザー名をクリック可能にする）
  const renderNotificationBody = (notification: Notification) => {
    const metadata = notification.metadata as Record<string, unknown>;
    
    // 入退室通知の場合、ユーザー名をクリック可能にする
    // 入退室通知の場合、ユーザー名をクリック可能にする
    if (notification.type === 'party_member_joined' && metadata?.joinedUserDisplayId) {
      const displayId = metadata.joinedUserDisplayId as string;
      const body = notification.body.replace(`@${displayId}`, '');
      return (
        <span>
          <button
            className="text-blue-600 hover:text-blue-800 underline"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/profile/${displayId}`);
            }}
          >
            @{displayId}
          </button>
          {body}
        </span>
      );
    }
    
    if (notification.type === 'party_member_left' && metadata?.leftUserDisplayId) {
      const displayId = metadata.leftUserDisplayId as string;
      const body = notification.body.replace(`@${displayId}`, '');
      return (
        <span>
          <button
            className="text-blue-600 hover:text-blue-800 underline"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/profile/${displayId}`);
            }}
          >
            @{displayId}
          </button>
          {body}
        </span>
      );
    }
    
    // その他の通知は通常通り表示
    return notification.body;
  };

  // リアルタイム通知更新
  useRealtime({
    onNotificationCreated: (newNotification) => {
      console.log('リアルタイム通知作成:', newNotification);
      // 自分の通知のみ処理
      if (newNotification.userId === user?.id) {
        console.log('自分の通知が作成されました:', newNotification.title);
        setRecentNotifications(prev => {
          // 既に存在する場合は追加しない
          if (prev.some(n => n.id === newNotification.id)) {
            return prev;
          }
          // 最新10件を保持
          return [newNotification, ...prev.slice(0, 9)];
        });
        // 未読数を即座に更新
        setUnreadCount(prev => {
          console.log('未読数を更新:', prev, '→', prev + 1);
          return prev + 1;
        });
      }
    },
    onNotificationUpdated: (updatedNotification) => {
      console.log('リアルタイム通知更新:', updatedNotification);
      // 自分の通知のみ処理
      if (updatedNotification.userId === user?.id) {
        setRecentNotifications(prev => 
          prev.map(notification => 
            notification.id === updatedNotification.id ? updatedNotification : notification
          )
        );
        // 既読状態が変更された場合のみ未読数を更新
        if (updatedNotification.isRead) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      }
    }
  });

  // 定期的に未読数を更新（リアルタイム更新のフォールバック）
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 5000); // 5秒ごとに更新

    return () => clearInterval(interval);
  }, [isAuthenticated, fetchUnreadCount]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUnreadCount();
    }
  }, [isAuthenticated, fetchUnreadCount]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Sheet onOpenChange={(open) => {
      if (open) {
        fetchRecentNotifications();
      } else {
        // 通知タブを閉じた時に既読にする
        const unreadNotifications = recentNotifications.filter((notification: Notification) => !notification.isRead);
        if (unreadNotifications.length > 0) {
          markAllAsRead();
        }
      }
    }}>
      <SheetTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="text-muted-foreground hover:text-foreground hover:bg-accent relative"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
          <span className="sr-only">通知</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="bg-card [&>button]:text-muted-foreground [&>button]:hover:text-foreground flex flex-col w-[400px] max-w-[90vw]">
        <SheetHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsDeleteDialogOpen(true)}
              className="text-foreground hover:text-foreground hover:bg-accent"
            >
              <Trash className="h-4 w-4 text-[hsl(var(--state-error))]" />
            </Button>
            <SheetTitle className="text-foreground flex-1 text-center absolute left-1/2 transform -translate-x-1/2">通知</SheetTitle>
            <div className="w-20"></div> {/* 右側のスペーサー（ボタン幅に合わせて調整） */}
          </div>
        </SheetHeader>
        <div className="mt-6 flex-1 overflow-hidden px-0">
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">読み込み中...</p>
            </div>
          ) : recentNotifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">通知はありません</p>
            </div>
          ) : (
            <div className="h-full overflow-y-auto space-y-3 px-0">
              {recentNotifications.map(notification => (
                <div 
                  key={notification.id}
                  className={`p-4 rounded-lg border border-border transition-colors cursor-pointer hover:bg-accent/50 relative w-full mx-0 overflow-hidden ${
                    !notification.isRead ? 'before:absolute before:top-0 before:left-0 before:w-0 before:h-0 before:border-l-[16px] before:border-l-[hsl(var(--state-error))] before:border-b-[16px] before:border-b-transparent before:z-10' : ''
                  }`}
                  onClick={() => {
                    // 通知を既読にする
                    if (!notification.isRead) {
                      markAsRead(notification.id);
                    }
                    // 通知に関連するリンクがあれば遷移
                    if (notification.linkUrl) {
                      router.push(notification.linkUrl);
                    }
                  }}
                >
                  <div className="flex items-start gap-3 w-full">
                    <div className="flex-shrink-0 text-muted-foreground">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0 w-full">
                      <h4 className="font-medium text-sm w-full">
                        {notification.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2 w-full">
                        {renderNotificationBody(notification)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2 w-full">
                        {new Date(notification.createdAt).toLocaleString('ja-JP')}
                      </p>
                    </div>
                  </div>

                </div>
              ))}
              

            </div>
          )}
        </div>
      </SheetContent>

      {/* 削除確認ダイアログ */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogTitle className="flex items-center gap-2">
            <Trash className="h-5 w-5 text-[hsl(var(--state-error))]" />
            通知を削除
          </DialogTitle>
          <DialogDescription>
            すべての通知を削除します。この操作は取り消せません。
          </DialogDescription>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              キャンセル
            </Button>
            <Button
              variant="destructive"
              onClick={bulkDeleteNotifications}
              disabled={isDeleting}
            >
              {isDeleting ? '削除中...' : '削除'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
