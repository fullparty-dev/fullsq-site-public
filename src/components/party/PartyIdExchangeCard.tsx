'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { 
  ThumbsUp, 
  ThumbsDown, 
  Users, 
  Gamepad2, 
  Headset, 
  CheckCircle2, 
  User,
  Copy,
  LogOut,
  Crown
} from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import type { Party } from '@/types/schema'

// APIレスポンス用の型定義
interface UserWithGameProfile {
  id: string;
  displayID: string;
  name: string;
  avatarUrl?: string;
  gameProfile?: {
    gameIds?: Array<{
      gameId: string;
      value: string;
    }>;
    vcIds?: Array<{
      vcToolId: string;
      value: string;
    }>;
  } | null;
}

// ゲーム名とVCツール名のマッピング
const GAME_NAMES: Record<string, string> = {
  'apex': 'APEX',
  'valorant': 'Valorant',
  'ow2': 'Overwatch 2',
  'r6s': 'Rainbow Six Siege',
  'bf': 'Battlefield',
  'cod': 'Call of Duty',
  'marvelrivals': 'Marvel Rivals'
};

const VC_TOOL_NAMES: Record<string, string> = {
  'discord': 'Discord',
  'ps_party': 'PlayStation Party',
  'switch': 'Nintendo Switch',
  'xbox': 'Xbox Live',
  'in_game': 'インゲームVC',
  'none': 'なし'
};

interface PartyIdExchangeCardProps {
  party: Party
  currentUserId: string
  onLeaveParty: (skipConfirmation?: boolean) => void
}

export default function PartyIdExchangeCard({ 
  party, 
  currentUserId, 
  onLeaveParty 
}: PartyIdExchangeCardProps) {
  const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({})
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const toast = useToast()

  // アクティブメンバー数を計算
  const activeMembers = party.members?.filter(member => 
    member.leftAt === null || member.leftAt === undefined
  ) || []
  const activeMemberCount = activeMembers.length

  // パーティ成立判定
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers
  const isPartialParty = !party.requireFull && activeMemberCount >= 2

  // ホストのIDを取得
  const hostId = party.hostId

  // 成立していない場合は何も表示しない
  if (!isFullParty && !isPartialParty) {
    return null
  }

  // 全メンバーを取得（自分以外 + 自分の順で並べる）
  const otherMembers = activeMembers
    ?.filter((member) => {
      return member.user?.id && member.user.id !== currentUserId
    })
    .map((member) => {
      // APIレスポンスの型を考慮して型アサーションを使用
      const userWithGameProfile = member.user as UserWithGameProfile;
      
      // 構造化データから ID を取得
      const getGameId = (gameId: string) => {
        return userWithGameProfile?.gameProfile?.gameIds?.find(
          item => item.gameId === gameId
        )?.value || '';
      };

      const getVcId = (vcToolId: string) => {
        return userWithGameProfile?.gameProfile?.vcIds?.find(
          item => item.vcToolId === vcToolId
        )?.value || '';
      };

      return {
        id: member.user?.id || '',
        name: member.user?.name || `User ${member.user?.id?.slice(0, 8)}`,
        displayID: member.user?.displayID || '',
        avatarUrl: member.user?.avatarUrl,
        devices: member.user?.devices || [],
        isCurrentUser: false,
        getGameId,
        getVcId
      }
    }) || []

  // 自分のデータを取得
  const currentUserMember = activeMembers?.find((member) => {
    return member.user?.id === currentUserId
  })

  const currentUser = currentUserMember ? (() => {
    const userWithGameProfile = currentUserMember.user as UserWithGameProfile;
    
    const getGameId = (gameId: string) => {
      return userWithGameProfile?.gameProfile?.gameIds?.find(
        item => item.gameId === gameId
      )?.value || '';
    };

    const getVcId = (vcToolId: string) => {
      return userWithGameProfile?.gameProfile?.vcIds?.find(
        item => item.vcToolId === vcToolId
      )?.value || '';
    };

    return {
      id: currentUserMember.user?.id || '',
      name: currentUserMember.user?.name || `User ${currentUserMember.user?.id?.slice(0, 8)}`,
      displayID: currentUserMember.user?.displayID || '',
      avatarUrl: currentUserMember.user?.avatarUrl,
      devices: currentUserMember.user?.devices || [],
      isCurrentUser: true,
      getGameId,
      getVcId
    };
  })() : null

  // メンバーの型定義
  type MemberType = {
    id: string;
    name: string;
    displayID: string;
    avatarUrl?: string;
    devices: string[];
    isCurrentUser: boolean;
    getGameId: (gameId: string) => string;
    getVcId: (vcToolId: string) => string;
  };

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

  const handleEvaluation = (memberId: string, rating: 'up' | 'down' | null) => {
    setEvaluations(prev => ({
      ...prev,
      [memberId]: prev[memberId] === rating ? null : rating
    }))
  }

  const handleFinishEvaluation = () => {
    // 確認モーダルを表示
    setConfirmDialogOpen(true)
  }

  const handleConfirmFinish = async () => {
    setIsEvaluating(true)
    setConfirmDialogOpen(false)
    
    try {
      // TODO: 評価をAPIに送信
      
      // 評価完了のトースト表示
      toast.success('評価を完了しました', 'パーティから退出します')
      
      // 少し待ってからパーティから退出（確認をスキップ）
      setTimeout(() => {
        onLeaveParty(true)
      }, 1000)
      
    } catch (error) {
      console.error('評価送信エラー:', error)
      toast.error('評価の送信に失敗しました')
      setIsEvaluating(false)
    }
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label}をコピーしました`);
  };

  return (
    <Card className="mb-4 border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <CardTitle className="text-lg font-semibold text-gray-800">
            {isFullParty ? "フルパーティ成立!" : "パーティ成立!"}
          </CardTitle>
        </div>
        <div className="flex justify-center space-x-2">
          <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200">
            <Users className="h-3 w-3 mr-1" />
            {activeMemberCount}/{party.maxMembers}人
          </Badge>
          {party.requireFull && !isFullParty && (
            <Badge variant="outline" className="text-orange-600 border-orange-300">
              部分成立
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-center text-sm text-gray-600">
          メンバーとIDを交換して、さっそく一緒に遊びましょう！
        </p>

        {/* ID交換表示 */}
        <div className="space-y-3">
          {allMembers.map((member) => (
            <div key={member.id} className={`p-4 rounded-lg border ${
              member.isCurrentUser 
                ? 'bg-blue-50 border-blue-200 shadow-sm' 
                : 'bg-white border-gray-200 shadow-sm'
            }`}>
              <div className="flex items-start space-x-3">
                {/* アバター */}
                <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={member.avatarUrl} alt={member.name} />
                    <AvatarFallback className="bg-gray-100 text-gray-600">
                      {member.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {member.id === hostId && (
                    <div className="absolute -top-1 -left-1 bg-yellow-500 rounded-full p-0.5 shadow-sm">
                      <Crown className="h-3 w-3 text-white" />
                    </div>
                  )}
                </div>

                {/* メンバー情報 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="font-medium text-gray-900 truncate">
                      {member.name}
                    </h3>
                    {member.isCurrentUser && (
                      <Badge variant="outline" className="text-blue-600 border-blue-300 text-xs">
                        <User className="h-3 w-3 mr-1" />
                        あなた
                      </Badge>
                    )}
                  </div>

                  {/* ゲームID */}
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Gamepad2 className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-700">
                        {GAME_NAMES[party.gameTitle] || party.gameTitle}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <code className="text-sm bg-gray-100 px-2 py-1 rounded font-mono">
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
                          className="h-6 w-6 p-0"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    {!member.getGameId?.(party.gameTitle) && (
                      <p className="text-xs text-red-500">
                        プロフィールで設定してください
                      </p>
                    )}
                  </div>

                  {/* VCツールID */}
                  {party.vcTool && party.vcTool !== 'なし' && (
                    <>
                      <Separator className="my-2" />
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Headset className="h-4 w-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">
                            {VC_TOOL_NAMES[party.vcTool.toLowerCase()] || party.vcTool}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <code className="text-sm bg-gray-100 px-2 py-1 rounded font-mono">
                            {member.getVcId?.(party.vcTool.toLowerCase()) || '未設定'}
                          </code>
                          {member.getVcId?.(party.vcTool.toLowerCase()) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(
                                member.getVcId?.(party.vcTool.toLowerCase()) || '', 
                                'VCツールID'
                              )}
                              className="h-6 w-6 p-0"
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                        {!member.getVcId?.(party.vcTool.toLowerCase()) && (
                          <p className="text-xs text-red-500">
                            プロフィールで設定してください
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
                
                {/* 評価ボタン（自分以外のみ） */}
                {!member.isCurrentUser && (
                  <div className="flex flex-col space-y-1">
                    <Button
                      variant={evaluations[member.id] === 'up' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleEvaluation(member.id, 'up')}
                      className="h-8 w-8 p-0"
                    >
                      <ThumbsUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={evaluations[member.id] === 'down' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleEvaluation(member.id, 'down')}
                      className="h-8 w-8 p-0"
                    >
                      <ThumbsDown className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <Separator />

        <div className="text-center space-y-3">
          <Button 
            onClick={handleFinishEvaluation}
            disabled={isEvaluating}
            className="bg-blue-600 hover:bg-blue-700 text-white"
            size="lg"
          >
            <LogOut className="h-4 w-4 mr-2" />
            {isEvaluating ? '評価中...' : 'プレイ終了（評価を終わる）'}
          </Button>
          
          <p className="text-xs text-gray-500">
            評価は相手に通知されず、次回以降のマッチング最適化のために使用されます
          </p>
        </div>
      </CardContent>

      {/* 確認モーダル */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>プレイ終了の確認</DialogTitle>
            <DialogDescription>
              プレイを終了してパーティから退出しますか？
              <br />
              設定した評価は保存されます。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialogOpen(false)}
              disabled={isEvaluating}
            >
              キャンセル
            </Button>
            <Button
              onClick={handleConfirmFinish}
              disabled={isEvaluating}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isEvaluating ? '処理中...' : 'はい、終了する'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
