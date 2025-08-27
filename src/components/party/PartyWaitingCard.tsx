'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { 
  Clock, 
  Users, 
  UserX, 
  Timer,
  Info,
  Crown,
  LogOut,
  Gamepad2,
  Headset
} from 'lucide-react'
import { useRouter } from 'next/navigation'

import type { Party } from '@/types/schema'

// ゲーム名マッピング
const GAME_NAMES: Record<string, string> = {
  'apex': 'Apex Legends',
  'valorant': 'VALORANT',
  'ow2': 'Overwatch 2',
  'r6s': 'Rainbow Six Siege',
  'bf': 'Battlefield',
  'cod': 'Call of Duty',
  'marvelrivals': 'Marvel Rivals',
  'fortnite': 'Fortnite',
  'csgo2': 'CS:GO 2'
};

const VC_TOOL_NAMES: Record<string, string> = {
  'discord': 'Discord',
  'ps_party': 'PlayStation Party',
  'switch': 'Nintendo Switch',
  'xbox': 'Xbox Live',
  'in_game': 'ゲーム内VC',
  'none': 'なし'
};

interface PartyWaitingCardProps {
  party: Party
  currentUserId: string
  onLeaveParty?: (skipConfirmation?: boolean) => void
  partyCard?: React.ReactNode
  isEvaluating?: boolean
}

export default function PartyWaitingCard({ party, onLeaveParty, partyCard, isEvaluating = false }: PartyWaitingCardProps) {
  const router = useRouter()
  

  
  // アクティブメンバー数を計算（ホストを先頭にソート）
  const activeMembers = party.members
    ?.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    )
    .sort((a, b) => {
      // ホストを先頭にソート
      if (a.user?.id === party.hostId) return -1;
      if (b.user?.id === party.hostId) return 1;
      return 0;
    }) || []
  const activeMemberCount = activeMembers.length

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
    const createdDate = new Date(party.createdAt);
    const minutesFromCreation = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60));
    const minutesFromStartTime = Math.abs(Math.floor((startDate.getTime() - createdDate.getTime()) / (1000 * 60)));
    
    // 作成から5分以内で、開始時間が作成時間に近い（3分以内）場合は「今すぐ」パーティと判定
    return minutesFromCreation <= 5 && minutesFromStartTime <= 3;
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

  // パーティ成立判定
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers && isStartTimeReached()
  const isPartialParty = !party.requireFull && activeMemberCount >= 2 && isStartTimeReached()
  const isPartyEstablished = isFullParty || isPartialParty



  // パーティが成立している場合は何も表示しない（ID交換画面に移行）
  if (isPartyEstablished && isStartTimeReached()) {
    return null;
  }

  // 待機状態の判定
  const isWaitingForTime = !isStartTimeReached();
  const isWaitingForMembers = !isPartyEstablished;

  // カードの色とアイコンを決定
  const getCardStyle = () => {
    if (isWaitingForTime && isWaitingForMembers) {
      return {
        bg: "bg-gradient-to-br from-orange-500/10 to-red-500/10",
        icon: UserX,
        iconColor: "text-orange-500",
        title: "開始時間・パーティ成立待ち"
      };
    } else if (isWaitingForTime) {
      return {
        bg: "bg-gradient-to-br from-blue-500/10 to-indigo-500/10",
        icon: Clock,
        iconColor: "text-secondary",
        title: isNowParty() ? "メンバー待ち" : "開始時間待ち"
      };
    } else if (isWaitingForMembers) {
      return {
        bg: "bg-gradient-to-br from-orange-500/10 to-red-500/10",
        icon: UserX,
        iconColor: "text-orange-500",
        title: "パーティ成立待ち"
      };
    }
  };

  const cardStyle = getCardStyle();
  const IconComponent = cardStyle?.icon || Clock;

  return (
    <Card className={`mb-4 border-0 shadow-lg ${cardStyle?.bg}`}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <IconComponent className={`h-5 w-5 ${cardStyle?.iconColor}`} />
          <CardTitle className="text-lg font-semibold text-foreground">
            {cardStyle?.title}
          </CardTitle>
        </div>
        <div className="flex justify-center space-x-2">
          {isWaitingForTime && (
            <Badge variant="secondary" className="bg-secondary/20 text-secondary border-secondary/30">
              {isNowParty() ? "即座開始" : "スケジュール開始"}
            </Badge>
          )}
          {isWaitingForMembers && (
            <Badge variant="secondary" className="bg-orange-500/20 text-orange-500 border-orange-500/30">
              {party.requireFull ? "フルパーティ待ち" : "参加者待ち"}
            </Badge>
          )}
        </div>
        <div className="flex justify-center space-x-4 text-sm text-muted-foreground">
          <div className="flex items-center space-x-1">
            <Gamepad2 className="h-4 w-4" />
            <span>{GAME_NAMES[party.gameTitle] || party.gameTitle}</span>
          </div>
          {party.vcTool && party.vcTool !== 'なし' && (
            <div className="flex items-center space-x-1">
              <Headset className="h-4 w-4" />
              <span>{VC_TOOL_NAMES[party.vcTool.toLowerCase()] || party.vcTool}</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 開始時間情報 */}
        {isWaitingForTime && (
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center space-x-2">
              <Timer className="h-4 w-4 text-secondary" />
              <p className="text-lg font-semibold text-foreground">
                {getStartTimeDisplay()}
              </p>
            </div>
            {!isNowParty() && (
              <p className="text-sm text-muted-foreground">
                {diffMinutes > 60 
                  ? `あと${Math.floor(diffMinutes / 60)}時間${diffMinutes % 60}分`
                  : `あと${diffMinutes}分`
                }
              </p>
            )}
          </div>
        )}

        {/* メンバー状況 */}
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">参加メンバー</span>
            </div>
            <span className="text-sm font-semibold text-foreground">
              {activeMemberCount}/{party.maxMembers}人
            </span>
          </div>
          
          {/* 参加メンバー一覧 */}
          <div className="space-y-2">
            {activeMembers.length > 0 ? (
              activeMembers.map((member, index) => (
                <button
                  key={member.user?.id || `member-${index}`}
                  onClick={() => {
                    router.push(`/profile/${member.user?.displayID}`)
                  }}
                  className="flex items-center space-x-2 w-full text-left hover:bg-accent rounded-lg p-1 transition-colors"
                >
                  <div className="relative">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={member.user?.avatarUrl} alt={member.user?.name} />
                      <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                        {member.user?.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {member.user?.id === party.hostId && (
                      <div className="absolute -top-0.5 -left-0.5 bg-yellow-500 rounded-full p-0.5 shadow-sm">
                        <Crown className="h-2 w-2 text-foreground" />
                      </div>
                    )}
                  </div>
                  <span className="text-sm text-foreground truncate">
                    {member.user?.name || `User ${member.user?.id?.slice(0, 8)}`}
                  </span>
                </button>
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-2">
                まだ参加メンバーがいません
              </p>
            )}
          </div>
        </div>

        {/* お知らせ */}
        <div className={`flex items-start space-x-2 text-xs rounded-lg p-3 border ${
          isWaitingForTime && isWaitingForMembers
            ? "text-orange-500 bg-orange-500/10 border-orange-500/20"
            : isWaitingForTime
            ? "text-blue-500 bg-blue-500/10 border-blue-500/20"
            : "text-orange-500 bg-orange-500/10 border-orange-500/20"
        }`}>
          <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">
              {party.requireFull ? (
                isWaitingForTime ? (
                  <>
                    <span className="text-foreground">成立条件:</span> フルパーティで成立&開始時刻になれば成立
                  </>
                ) : (
                  <>
                    <span className="text-foreground">成立条件:</span> フルパーティで成立
                  </>
                )
              ) : isWaitingForMembers ? (
                isNowParty() ? (
                  <>
                    <span className="text-foreground">成立条件:</span> メンバーが2人以上で成立
                  </>
                ) : (
                  <>
                    <span className="text-foreground">成立条件:</span> メンバーが2人以上&開始時間になれば成立
                  </>
                )
              ) : (
                <>
                  <span className="text-foreground">成立条件:</span> 開始時間になれば成立
                </>
              )}
            </p>
            <p>
              {isWaitingForTime && isWaitingForMembers
                ? "開始時間と成立条件の両方を満たすまでID交換は開始されません"
                : isWaitingForTime
                ? "5分前からID交換が開始されます"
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
              onClick={() => onLeaveParty(false)}
              disabled={isEvaluating}
              className="text-muted-foreground border-border hover:bg-accent"
            >
              <LogOut className="h-4 w-4 mr-2" />
              {isEvaluating ? '処理中...' : 'パーティから退出'}
            </Button>
          </div>
        )}

        {/* パーティ詳細カード */}
        {partyCard}
      </CardContent>
    </Card>
  )
}
