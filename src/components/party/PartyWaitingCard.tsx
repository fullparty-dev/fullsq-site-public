'use client'

import { 
  Clock, 
  UserX, 
  Timer,
  Info,
  LogOut,
  MessageSquare
} from 'lucide-react'
import { useState, useCallback, useEffect } from 'react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RefreshSpinner } from '@/components/ui/refresh-spinner'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { useAuth } from '@/hooks/useAuth'
import { useRealtime } from '@/hooks/useRealtime'
import { authFetch } from '@/lib/auth'
import { PartyChat } from './PartyChat'
import type { PartyWaitingCardProps } from '@/types/schema'





export default function PartyWaitingCard({ party, onLeaveParty, partyCard, onRefresh }: PartyWaitingCardProps & { partyCard?: React.ReactNode; onRefresh?: () => Promise<void> }) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { userData } = useAuth();

  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  // パーティチャットの未読数を取得
  const fetchUnreadCount = useCallback(async () => {
    if (!userData?.id) return;

    try {
      const res = await authFetch('/api/notifications', {
        method: 'GET',
      });
      const data = await res.json() as {
        notifications: Array<{
          id: string;
          type: string;
          isRead: boolean;
          metadata?: {
            partyId?: string;
            messageCount?: number;
          };
        }>;
      };

      // このパーティの未読通知をカウント
      const partyUnreadNotifications = data.notifications.filter(
        (n) =>
          n.type === 'party_chat_message' &&
          !n.isRead &&
          n.metadata?.partyId === party.id
      );

      // メッセージ数を合計
      const totalUnread = partyUnreadNotifications.reduce((sum, n) => {
        return sum + (n.metadata?.messageCount || 1);
      }, 0);

      setUnreadCount(totalUnread);
    } catch {
      // エラーは無視
    }
  }, [party.id, userData?.id]);

  useEffect(() => {
    void fetchUnreadCount();
  }, [fetchUnreadCount]);

  // リアルタイム更新: 通知が来たら未読数を更新
  const handleNotification = useCallback(
    (data: unknown) => {
      const notification = data as {
        type?: string;
        metadata?: {
          partyId?: string;
          messageCount?: number;
        };
      };
      if (
        notification.type === 'party_chat_message' &&
        notification.metadata?.partyId === party.id
      ) {
        void fetchUnreadCount();
      }
    },
    [party.id, fetchUnreadCount]
  );

  // リアルタイム更新: party-chatイベントが来たら未読数を更新
  const handlePartyChat = useCallback(
    (data: unknown) => {
      const eventData = data as {
        partyId?: string;
        message?: {
          type?: string;
          senderId?: string;
        };
      };
      // このパーティのメッセージで、自分が送信したもの以外の場合のみ更新
      if (
        eventData.partyId === party.id &&
        eventData.message?.senderId !== userData?.id
      ) {
        void fetchUnreadCount();
      }
    },
    [party.id, userData?.id, fetchUnreadCount]
  );

  useRealtime(
    {
      notification: handleNotification,
      'party-chat': handlePartyChat,
    },
    !!userData?.id
  );

  // チャットを開いた時に未読通知を既読にする
  const handleOpenChat = useCallback(async () => {
    setIsChatOpen(true);
    // チャットを開いた時に未読通知を既読にする
    if (unreadCount > 0) {
      try {
        const res = await authFetch('/api/notifications', {
          method: 'GET',
        });
        const data = await res.json() as {
          notifications: Array<{
            id: string;
            type: string;
            isRead: boolean;
            metadata?: {
              partyId?: string;
            };
          }>;
        };

        const partyNotifications = data.notifications.filter(
          (n) =>
            n.type === 'party_chat_message' &&
            !n.isRead &&
            n.metadata?.partyId === party.id
        );

        // 各通知を既読にする
        await Promise.all(
          partyNotifications.map((n) =>
            authFetch(`/api/notifications/${n.id}/read`, {
              method: 'POST',
            })
          )
        );

        setUnreadCount(0);
      } catch {
        // エラーは無視
      }
    }
  }, [party.id, unreadCount]);

  // アクティブメンバー数を計算（代表者制に対応）
  // party.memberCountが正しく設定されている場合はそれを使用、そうでなければmembersの長さを使用
  // 代表者制では、代表者と仲間の両方がmembersに含まれているため、lengthで正しくカウントされる
  // APIから取得されるparty.memberCountは既にleftAtでフィルタリング済みなので、それを優先使用
  const activeMemberCount = party.memberCount ?? (party.members || []).length;

  // 開始時間の判定
  const isStartTimeReached = () => {
    const startDate = new Date(party.startAt);
    const now = new Date();
    const diffMinutes = Math.floor((startDate.getTime() - now.getTime()) / (1000 * 60));
    return diffMinutes <= 5; // 5分以内なら「今すぐ」と判定
  }

  const startDate = new Date(party.startAt);
  const now = new Date();
  const diffMinutes = Math.floor((startDate.getTime() - now.getTime()) / (1000 * 60));

  // 「今すぐ」パーティかどうかを判定（作成から5分以内で開始時間がほぼ現在時刻）
  const isNowParty = () => {
    return false; // party.createdAtが存在しないため常にfalse
  };

  // 開始時間の表示文字列を決定
  const getStartTimeDisplay = () => {
    if (isNowParty()) {
      return "今すぐ";
    }
    return startDate.toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // パーティ成立判定（requireFullに応じて判定）
  const isPartyEstablished = party.requireFull 
    ? activeMemberCount === party.maxMembers && isStartTimeReached()
    : activeMemberCount >= 2 && isStartTimeReached();

  // デバッグログ
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.log('[PartyWaitingCard] Party status check', {
      partyId: party.id,
      activeMemberCount,
      maxMembers: party.maxMembers,
      requireFull: party.requireFull,
      isStartTimeReached: isStartTimeReached(),
      isPartyEstablished,
      members: party.members?.map(m => ({ 
        userId: m.userId, 
        isCompanion: (m as { isCompanion?: boolean }).isCompanion
      })) || []
    });
  }

  // PartyStatusManagerでhasBeenEstablishedに基づいてID交換画面/待機画面を切り替えるため、
  // ここではnullを返さない（常に待機画面を表示する）
  // PartyStatusManagerがhasBeenEstablished=trueの場合はPartyIdExchangeCardを表示するため、
  // このコンポーネントは呼ばれないはず

  // 待機状態の判定
  const isWaitingForTime = !isStartTimeReached();
  const isWaitingForMembers = !isPartyEstablished;

  // カードの色とアイコンを決定
  const getCardStyle = () => {
    const requireFullText = party.requireFull ? `（${party.maxMembers}人必要）` : '';
    
    if (isWaitingForTime && isWaitingForMembers) {
      return {
        bg: "bg-gradient-to-br from-[hsl(var(--state-warning))]/10 to-[hsl(var(--state-error))]/10",
        icon: UserX,
        iconColor: "text-[hsl(var(--state-warning))]",
        title: `開始時間・参加者待ち${requireFullText}`
      };
    } else if (isWaitingForTime) {
      return {
        bg: "bg-gradient-to-br from-[hsl(var(--ui-waiting-blue))]/10 to-[hsl(var(--ui-waiting-indigo))]/10",
        icon: Clock,
        iconColor: "text-secondary",
        title: "開始時間待ち"
      };
    } else if (isWaitingForMembers) {
      return {
        bg: "bg-gradient-to-br from-[hsl(var(--state-warning))]/10 to-[hsl(var(--state-error))]/10",
        icon: UserX,
        iconColor: "text-[hsl(var(--state-warning))]",
        title: `参加者待ち${requireFullText}`
      };
    }
    return {
      bg: "bg-gradient-to-br from-[hsl(var(--ui-waiting-blue))]/10 to-[hsl(var(--ui-waiting-indigo))]/10",
      icon: Clock,
      iconColor: "text-secondary",
      title: "待機中"
    };
  };

  const cardStyle = getCardStyle();
  const IconComponent = cardStyle?.icon || Clock;

  return (
    <Card className={`mb-4 border-0 shadow-lg ${cardStyle?.bg}`}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 flex-1 justify-center">
            <IconComponent className={`h-5 w-5 ${cardStyle?.iconColor}`} />
            <CardTitle className="text-lg font-semibold text-foreground">
              {cardStyle?.title}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {/* チャットボタン */}
            <Button
              onClick={handleOpenChat}
              variant="secondary"
              size="icon"
              className="relative h-8 w-8 p-0"
              title="パーティチャットを開く"
            >
              <MessageSquare className="h-4 w-4" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-4 min-w-[16px] p-0 px-1 flex items-center justify-center text-[10px]"
                >
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Badge>
              )}
            </Button>
            {/* 更新ボタン */}
            {onRefresh && (
              <Button
                onClick={handleRefresh}
                disabled={isRefreshing}
                variant="secondary"
                size="sm"
                className="h-8 w-8 p-0"
                title="状態を更新"
              >
                <RefreshSpinner size="md" spinning={isRefreshing} />
              </Button>
            )}
          </div>
        </div>

      </CardHeader>
      <CardContent className="space-y-4">
        {/* 開始時間情報 */}
        {isWaitingForTime && (
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2">
              <Timer className="h-4 w-4 text-secondary" />
              <p className="text-lg font-semibold text-foreground">
                {getStartTimeDisplay()}
                {!isNowParty() && (
                  <span className="text-sm text-muted-foreground ml-2">
                    （{diffMinutes > 60 
                      ? `あと${Math.floor(diffMinutes / 60)}時間${diffMinutes % 60}分`
                      : `あと${diffMinutes}分`
                    }）
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* パーティ詳細カード */}
        {partyCard}

        {/* お知らせ */}
        <div className={`flex items-start space-x-2 text-xs rounded-lg p-3 border ${
          isWaitingForTime && isWaitingForMembers
            ? "text-[hsl(var(--state-warning))] bg-[hsl(var(--state-warning))]/10 border-[hsl(var(--state-warning))]/20"
            : isWaitingForTime
            ? "text-[hsl(var(--ui-waiting-blue))] bg-[hsl(var(--ui-waiting-blue))]/10 border-[hsl(var(--ui-waiting-blue))]/10"
            : "text-[hsl(var(--state-warning))] bg-[hsl(var(--state-warning))]/10 border-[hsl(var(--state-warning))]/20"
        }`}>
          <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">
              {isWaitingForTime ? (
                <>
                  <span className="text-foreground">成立条件:</span> {party.requireFull 
                    ? `${party.maxMembers}人で成立&開始時刻になれば成立`
                    : '2人以上で成立&開始時刻になれば成立'}
                </>
              ) : (
                <>
                  <span className="text-foreground">成立条件:</span> {party.requireFull 
                    ? `${party.maxMembers}人で成立`
                    : '2人以上で成立'}
                </>
              )}
            </p>
            <p>
              {isWaitingForTime && isWaitingForMembers
                ? "開始時間と成立条件の両方を満たすまでID交換は開始されません"
                : isWaitingForTime
                ? "5分前からID交換が開始されます"
                : party.requireFull
                ? `最大人数（${party.maxMembers}人）に達するまでID交換は開始されません`
                : "成立条件を満たすまでID交換は開始されません"
              }
            </p>
          </div>
        </div>

        {/* 退出ボタン */}
        {onLeaveParty && (
          <div className="text-center pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // イベント追跡はButtonコンポーネントで自動的に行われる
                onLeaveParty();
              }}
              disabled={isRefreshing}
              className="text-[hsl(var(--state-error))] border-[hsl(var(--state-error))] hover:bg-[hsl(var(--state-error))] hover:text-[hsl(var(--ui-white))]"
            >
              <LogOut className="h-4 w-4 mr-2" />
              パーティから退出
            </Button>
          </div>
        )}
      </CardContent>

      {/* チャットモーダル */}
      <Dialog open={isChatOpen} onOpenChange={setIsChatOpen}>
        <DialogContent className="max-w-lg p-0 h-[80vh] flex flex-col">
          <DialogTitle className="sr-only">パーティチャット</DialogTitle>
          <DialogDescription className="sr-only">
            パーティメンバーとのチャット
          </DialogDescription>
          <PartyChat partyId={party.id} onClose={() => setIsChatOpen(false)} />
        </DialogContent>
      </Dialog>
    </Card>
  )
}
