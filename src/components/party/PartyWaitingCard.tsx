'use client'

import { 
  Clock, 
  UserX, 
  Timer,
  Info,
  LogOut
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { PartyWaitingCardProps } from '@/types/schema'





export default function PartyWaitingCard({ party, onLeaveParty, partyCard, isEvaluating = false }: PartyWaitingCardProps) {
  

  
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
        bg: "bg-gradient-to-br from-[hsl(var(--state-warning))]/10 to-[hsl(var(--state-error))]/10",
        icon: UserX,
        iconColor: "text-[hsl(var(--state-warning))]",
        title: party.requireFull ? "開始時間・フルパーティ成立待ち" : "開始時間・参加者待ち"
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
        title: party.requireFull ? "フルパーティ成立待ち" : "参加者待ち"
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
        <div className="flex items-center justify-center space-x-2">
          <IconComponent className={`h-5 w-5 ${cardStyle?.iconColor}`} />
          <CardTitle className="text-lg font-semibold text-foreground">
            {cardStyle?.title}
          </CardTitle>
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
              className="text-[hsl(var(--state-error))] border-[hsl(var(--state-error))] hover:bg-[hsl(var(--state-error))] hover:text-white"
            >
              <LogOut className="h-4 w-4 mr-2" />
              {isEvaluating ? '処理中...' : 'パーティから退出'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
