'use client'

import { 
  Gamepad2, 
  Headset, 
  CheckCircle2, 
  User,
  Copy,
  Crown,
  LogOut,
  MessageSquare
} from 'lucide-react'
import { useCallback, useState, useEffect } from 'react'

import { SmartAvatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RefreshSpinner } from '@/components/ui/refresh-spinner'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/components/ui/toast'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import type { PartyWithStringDates } from '@/types/schema'
import { PartyChat } from './PartyChat'
import { useAuth } from '@/hooks/useAuth'
import { useRealtime } from '@/hooks/useRealtime'
import { authFetch } from '@/lib/auth'

interface PartyIdExchangeCardProps {
  party: PartyWithStringDates
  currentUserId: string
  onLeaveParty: () => void
  partyCard?: React.ReactNode
  onRefresh?: () => Promise<void>
}

export default function PartyIdExchangeCard({ 
  party, 
  currentUserId, 
  onLeaveParty, 
  partyCard,
  onRefresh
}: PartyIdExchangeCardProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { userData } = useAuth();
  
  // プレイ終了ボタンのクリックハンドラーを安定化
  const handleLeaveClick = useCallback(() => {
    onLeaveParty();
  }, [onLeaveParty]);
  
  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };
  
  const toast = useToast()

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

  // メンバーの型定義
  type MemberType = {
    id: string;
    name: string;
    displayID: string;
    avatarUrl: string | undefined;
    userDevice: string | null;
    isCurrentUser: boolean;
    getGameId: (gameId: string) => string;
    getVcId: (vcToolId: string) => string;
  };

  // アクティブメンバー数を計算（ホストを先頭にソート）
  const activeMembers = (party.members || [])
    .filter(member => !member.leftAt || member.leftAt === null)
    .map(member => {
      const user = member.user;
      const gameProfile = user.gameProfile;
      
      // APIで既にRecord型に変換されているためそのまま使用
      const gameIds = (gameProfile?.gameIds as Record<string, string> | undefined) || {};
      const vcIds = (gameProfile?.vcIds as Record<string, string> | undefined) || {};
      
      return {
        id: user.id,
        name: user.name,
        displayID: user.displayID,
        avatarUrl: user.avatarUrl,
        userDevice: null,
        isCurrentUser: user.id === currentUserId,
        getGameId: (gameId: string) => gameIds[gameId] || '',
        getVcId: (vcToolId: string) => vcIds[vcToolId] || ''
      } as MemberType;
    });
  
  const activeMemberCount = activeMembers.length

  // ホストのIDを取得
  const hostId = party.hostId

  // 表示用の成立判定（タイトル表示のみ）
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers

  // PartyStatusManagerで成立判定済みのため、ここでは常に表示する

  // 全メンバーを取得（自分以外 + 自分の順で並べる）
  const otherMembers = activeMembers.filter(member => !member.isCurrentUser);
  const currentUser = activeMembers.find(member => member.isCurrentUser) || null;

  // メンバーの並び順を決定
  const sortMembers = (members: MemberType[]) => {
    return members.sort((a, b) => {
      const aIsHost = a.id === hostId;
      const bIsHost = b.id === hostId;
      const aIsCurrentUser = a.isCurrentUser;
      const bIsCurrentUser = b.isCurrentUser;

      // 自分がホストの場合、自分を一番上に
      if (aIsCurrentUser && aIsHost) return -1;
      if (bIsCurrentUser && bIsHost) return 1;

      // ホストを一番上に（自分がホストでない場合）
      if (aIsHost && !aIsCurrentUser) return -1;
      if (bIsHost && !bIsCurrentUser) return 1;

      // 自分を一番下に（自分がホストでない場合）
      if (aIsCurrentUser && !aIsHost) return 1;
      if (bIsCurrentUser && !bIsHost) return -1;

      // その他のメンバーは名前順
      return a.name.localeCompare(b.name);
    });
  };

  // 全メンバーを取得して並び順を決定
  const allMembers = sortMembers([
    ...otherMembers,
    ...(currentUser ? [currentUser] : [])
  ]);



  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label}をコピーしました`);
  };

  return (
    <Card className="mb-4 border-0 shadow-lg bg-gradient-to-br from-[hsl(var(--state-success))]/10 to-[hsl(var(--state-success-light))]/10">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2 flex-1 justify-center">
            <CheckCircle2 className="h-5 w-5 text-[hsl(var(--state-success))]" />
            <CardTitle className="text-lg font-semibold text-foreground">
              {isFullParty ? "フルパーティ成立!" : "パーティ成立!"}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {/* チャットボタン */}
            <Button
              onClick={handleOpenChat}
              variant="secondary"
              size="icon"
              className="h-8 w-8 p-0 relative"
              title="チャットを開く"
            >
              <MessageSquare className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-5 min-w-5 px-1 flex items-center justify-center text-[10px] rounded-full"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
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

        {party.requireFull && !isFullParty && !party.hasBeenEstablished && (
          <div className="flex justify-center">
            <Badge variant="outline" className="text-[hsl(var(--state-warning))] border-[hsl(var(--state-warning))]/30">
              部分成立
            </Badge>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-center text-sm text-muted-foreground">
          メンバーとIDを交換して、さっそく一緒に遊びましょう！
        </p>



        {/* ID交換表示 */}
        <div className="space-y-3">
          {allMembers.map((member) => (
            <div key={member.id} className="p-4 rounded-lg border bg-card border-border shadow-sm">
              <div className="flex items-start space-x-3">
                {/* アバター */}
                <div className="relative">
                  <SmartAvatar 
                    src={member.avatarUrl || null} 
                    alt={member.name} 
                    className="h-10 w-10 cursor-pointer"
                    size={40}
                    onClick={() => window.location.href = `/profile/${member.displayID}`}
                  />
                  {member.id === hostId && (
                    <Crown className="absolute -top-1 -left-1 h-4 w-4 text-[hsl(var(--state-warning))] bg-card-highlight rounded-full p-0.5" />
                  )}
                </div>

                {/* メンバー情報 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 
                      className="font-medium text-foreground truncate text-sm sm:text-base cursor-pointer"
                      onClick={() => window.location.href = `/profile/${member.displayID}`}
                    >
                      {member.name}
                    </h3>
                    {member.isCurrentUser && (
                      <Badge variant="outline" className="text-secondary border-secondary/30 text-xs">
                        <User className="h-3 w-3 mr-1" />
                        あなた
                      </Badge>
                    )}

                  </div>

                  {/* ゲームID */}
                  <div className="space-y-2">
                                        <div className="flex items-center space-x-2">
                      <Gamepad2 className="h-4 w-4 text-muted-foreground" />
                      <div className="relative inline-block">
                        <code className="text-xs sm:text-sm bg-muted px-2 py-1 pr-8 rounded font-mono">
                          {member.getGameId?.(party.gameTitle) || '未設定'}
                        </code>
                        {member.getGameId?.(party.gameTitle) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(
                              member.getGameId?.(party.gameTitle) || '', 
                              'ゲームID'
                            )}
                            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-5 w-5 p-0 hover:bg-accent"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {!member.getGameId?.(party.gameTitle) && member.isCurrentUser && (
                      <p className="text-xs text-destructive">
                        プロフィールで設定してください
                      </p>
                    )}
                  </div>

                  {/* VCツールID */}
                  {party.vcTool && party.vcTool !== 'none' && (
                    <>
                      <Separator className="my-2" />
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Headset className="h-4 w-4 text-muted-foreground" />
                          {party.vcTool === 'in_game' ? (
                            <p className="text-xs text-secondary">
                              上記ゲームID内で交換してください
                            </p>
                          ) : (
                            <div className="relative inline-block">
                              <code className="text-xs sm:text-sm bg-muted px-2 py-1 pr-8 rounded font-mono">
                                {member.getVcId?.(party.vcTool) || '未設定'}
                              </code>
                              {member.getVcId?.(party.vcTool) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyToClipboard(
                                    member.getVcId?.(party.vcTool) || '', 
                                    'VCツールID'
                                  )}
                                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-5 w-5 p-0 hover:bg-accent"
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                        {party.vcTool !== 'in_game' && !member.getVcId?.(party.vcTool) && member.isCurrentUser && (
                          <p className="text-xs text-destructive">
                            プロフィールで設定してください
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
                

              </div>
            </div>
          ))}
        </div>

        {/* パーティ詳細カード */}
        {partyCard}

        {/* 退出ボタン */}
        <div className="pt-4 border-t border-border">
          <Button 
            onClick={handleLeaveClick}
            disabled={isRefreshing}
            className="w-full"
            style={{ 
              backgroundColor: 'hsl(var(--theme-secondary))',
              borderColor: 'hsl(var(--theme-secondary))',
              color: 'hsl(var(--theme-secondary-foreground))'
            }}
          >
            <LogOut className="h-4 w-4 mr-2" />
            パーティから退出
          </Button>
        </div>

      </CardContent>
      
      {/* チャットモーダル */}
      <Dialog open={isChatOpen} onOpenChange={(open) => {
        setIsChatOpen(open);
        if (!open) {
          // チャットを閉じた時に未読数を再取得
          void fetchUnreadCount();
        }
      }}>
        <DialogContent className="max-w-2xl h-[80vh] p-0 flex flex-col">
          <DialogTitle className="sr-only">パーティチャット</DialogTitle>
          <DialogDescription className="sr-only">
            パーティメンバーとのチャットルーム
          </DialogDescription>
          <PartyChat partyId={party.id} onClose={() => setIsChatOpen(false)} />
        </DialogContent>
      </Dialog>
    </Card>
  )
}
