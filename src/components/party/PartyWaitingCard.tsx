'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Clock, 
  Users, 
  UserX, 
  AlertCircle, 
  Timer,
  Info
} from 'lucide-react'
import type { Party } from '@/types/schema'

interface PartyWaitingCardProps {
  party: Party
  currentUserId: string
}

export default function PartyWaitingCard({ party }: PartyWaitingCardProps) {
  // アクティブメンバー数を計算
  const activeMembers = party.members?.filter(member => 
    member.leftAt === null || member.leftAt === undefined
  ) || []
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
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers
  const isPartialParty = !party.requireFull && activeMemberCount >= 2
  const isPartyEstablished = isFullParty || isPartialParty

  // プログレスバーの値を計算
  const getProgressValue = () => {
    if (party.requireFull) {
      return (activeMemberCount / party.maxMembers) * 100;
    } else {
      return activeMemberCount >= 2 ? 100 : (activeMemberCount / 2) * 100;
    }
  };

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
        bg: "bg-gradient-to-br from-orange-50 to-red-50",
        icon: UserX,
        iconColor: "text-orange-600",
        title: "開始時間・パーティ成立待ち"
      };
    } else if (isWaitingForTime) {
      return {
        bg: "bg-gradient-to-br from-blue-50 to-indigo-50",
        icon: Clock,
        iconColor: "text-blue-600",
        title: isNowParty() ? "メンバー待ち" : "開始時間待ち"
      };
    } else if (isWaitingForMembers) {
      return {
        bg: "bg-gradient-to-br from-orange-50 to-red-50",
        icon: UserX,
        iconColor: "text-orange-600",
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
          <CardTitle className="text-lg font-semibold text-gray-800">
            {cardStyle?.title}
          </CardTitle>
        </div>
        <div className="flex justify-center space-x-2">
          {isWaitingForTime && (
            <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-blue-200">
              {isNowParty() ? "即座開始" : "スケジュール開始"}
            </Badge>
          )}
          {isWaitingForMembers && (
            <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200">
              条件未達成
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 開始時間情報 */}
        {isWaitingForTime && (
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center space-x-2">
              <Timer className="h-4 w-4 text-blue-600" />
              <p className="text-lg font-semibold text-gray-800">
                {getStartTimeDisplay()}
              </p>
            </div>
            {!isNowParty() && (
              <p className="text-sm text-gray-600">
                {diffMinutes > 60 
                  ? `あと${Math.floor(diffMinutes / 60)}時間${diffMinutes % 60}分`
                  : `あと${diffMinutes}分`
                }
              </p>
            )}
          </div>
        )}

        {/* メンバー状況 */}
        <div className="bg-white rounded-lg p-4 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">メンバー状況</span>
            </div>
            <span className="text-sm font-semibold text-gray-800">
              {activeMemberCount}/{party.maxMembers}人
            </span>
          </div>
          
          <Progress value={getProgressValue()} className="h-2 mb-3" />
          
          <div className="flex items-center justify-between text-xs text-gray-600">
            <span>現在</span>
            <span>
              {party.requireFull 
                ? (activeMemberCount >= party.maxMembers ? '満員' : `${party.maxMembers}人必要`)
                : (activeMemberCount >= 2 ? '条件達成' : '最低2人')
              }
            </span>
          </div>
        </div>

        {/* 成立条件 */}
        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
          <div className="flex items-start space-x-2">
            <Info className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-gray-600">
              <p className="font-medium mb-1">
                {party.requireFull ? (
                  <>
                    <span className="text-gray-800">成立条件:</span> {party.maxMembers}人全員が揃うこと
                  </>
                ) : (
                  <>
                    <span className="text-gray-800">成立条件:</span> 最低2人が揃うこと
                  </>
                )}
              </p>
              <p className="text-gray-500">
                {party.requireFull 
                  ? "満員にならないとID交換は開始されません"
                  : "2人以上になるとID交換が開始されます"
                }
              </p>
            </div>
          </div>
        </div>

        {/* 注意事項 */}
        <div className={`flex items-center space-x-2 text-xs rounded-lg p-2 border ${
          isWaitingForTime && isWaitingForMembers
            ? "text-orange-600 bg-orange-50 border-orange-100"
            : isWaitingForTime
            ? "text-blue-600 bg-blue-50 border-blue-100"
            : "text-orange-600 bg-orange-50 border-orange-100"
        }`}>
          <AlertCircle className="h-3 w-3 flex-shrink-0" />
          <span>
            {isWaitingForTime && isWaitingForMembers
              ? "開始時間とパーティ成立条件の両方を満たすまでID交換は開始されません"
              : isWaitingForTime
              ? "5分前からID交換が開始されます"
              : "条件を満たすまでID交換は開始されません"
            }
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
