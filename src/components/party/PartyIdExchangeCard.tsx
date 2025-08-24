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
import { getAuthToken } from '@/lib/auth'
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
    if (isEvaluating) return; // 重複実行を防ぐ
    
    setIsEvaluating(true)
    setConfirmDialogOpen(false)
    
    try {
      // 評価データを準備
      const evaluationData = Object.entries(evaluations)
        .filter(([, rating]) => rating !== null)
        .map(([memberId, rating]) => ({
          targetUserId: memberId,
          rating: rating as 'up' | 'down',
          partyId: party.id
        }))

      // 評価がある場合のみAPIに送信
      if (evaluationData.length > 0) {
        const promises = evaluationData.map(async (data) => {
          const response = await fetch('/api/party/evaluate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${await getAuthToken()}`,
            },
            body: JSON.stringify(data)
          })

          if (!response.ok) {
            const errorData = await response.json()
            throw new Error(errorData.error || '評価の送信に失敗しました')
          }

          return response.json()
        })

        await Promise.all(promises)
        
        // 評価完了のトースト表示
        toast.success('評価を完了しました', 'パーティから退出します')
      } else {
        // 評価なしの場合でもパーティを評価済みにマーク
        try {
          const response = await fetch('/api/party/evaluate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${await getAuthToken()}`,
            },
            body: JSON.stringify({
              partyId: party.id,
              skipEvaluation: true // 評価をスキップするフラグ
            })
          })

          if (!response.ok) {
            console.warn('評価スキップ時のパーティ更新に失敗しました');
          }
        } catch (error) {
          console.warn('評価スキップ時のエラー:', error);
        }
        
        // 評価なしの場合のトースト表示
        toast.success('評価をスキップしました', 'パーティから退出します')
      }
      
      // 少し待ってからパーティから退出（確認をスキップ）
      setTimeout(() => {
        onLeaveParty(true)
      }, 1000)
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '評価の送信に失敗しました')
    } finally {
      setIsEvaluating(false)
    }
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label}をコピーしました`);
  };

  return (
    <Card className="mb-4 border-0 shadow-lg bg-gradient-to-br from-green-500/10 to-emerald-500/10">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <CheckCircle2 className="h-5 w-5 text-green-500" />
          <CardTitle className="text-lg font-semibold text-foreground">
            {isFullParty ? "フルパーティ成立!" : "パーティ成立!"}
          </CardTitle>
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
        {party.requireFull && !isFullParty && (
          <div className="flex justify-center">
            <Badge variant="outline" className="text-orange-500 border-orange-500/30">
              部分成立
            </Badge>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-center text-sm text-muted-foreground">
          メンバーとIDを交換して、さっそく一緒に遊びましょう！
        </p>

        {/* メンバー状況 */}
        <div className="bg-card rounded-lg p-3 border border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">参加メンバー</span>
            </div>
            <span className="text-sm font-semibold text-foreground">
              {activeMemberCount}/{party.maxMembers}人
            </span>
          </div>
        </div>

        {/* ID交換表示 */}
        <div className="space-y-3">
          {allMembers.map((member) => (
            <div key={member.id} className={`p-4 rounded-lg border ${
              member.isCurrentUser 
                ? 'bg-secondary/10 border-secondary/20 shadow-sm' 
                : 'bg-card border-border shadow-sm'
            }`}>
              <div className="flex items-start space-x-3">
                {/* アバター */}
                <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={member.avatarUrl} alt={member.name} />
                    <AvatarFallback className="bg-muted text-muted-foreground">
                      {member.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {member.id === hostId && (
                    <div className="absolute -top-1 -left-1 bg-yellow-500 rounded-full p-0.5 shadow-sm">
                      <Crown className="h-3 w-3 text-foreground" />
                    </div>
                  )}
                </div>

                {/* メンバー情報 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="font-medium text-foreground truncate text-sm sm:text-base">
                      {member.name}
                    </h3>
                    {member.isCurrentUser && (
                      <Badge variant="outline" className="text-secondary border-secondary/30 text-xs">
                        <User className="h-3 w-3 mr-1" />
                        あなた
                      </Badge>
                    )}
                    {!member.isCurrentUser && (
                      <div className="flex space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEvaluation(member.id, 'up')}
                          disabled={evaluations[member.id] === 'down'}
                          className={`h-6 w-6 p-0 ${
                            evaluations[member.id] === 'down' 
                              ? 'opacity-50 cursor-not-allowed' 
                              : 'hover:bg-accent'
                          }`}
                        >
                          <ThumbsUp className={`h-3 w-3 ${
                            evaluations[member.id] === 'up' ? 'text-secondary' : 'text-muted-foreground'
                          }`} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEvaluation(member.id, 'down')}
                          disabled={evaluations[member.id] === 'up'}
                          className={`h-6 w-6 p-0 ${
                            evaluations[member.id] === 'up' 
                              ? 'opacity-50 cursor-not-allowed' 
                              : 'hover:bg-accent'
                          }`}
                        >
                          <ThumbsDown className={`h-3 w-3 ${
                            evaluations[member.id] === 'down' ? 'text-secondary' : 'text-muted-foreground'
                          }`} />
                        </Button>
                      </div>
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
                  {party.vcTool && party.vcTool !== 'なし' && party.vcTool.toLowerCase() !== 'none' && (
                    <>
                      <Separator className="my-2" />
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Headset className="h-4 w-4 text-muted-foreground" />
                          {party.vcTool.toLowerCase() === 'in_game' ? (
                            <p className="text-xs text-secondary">
                              上記ゲームID内で交換してください
                            </p>
                          ) : (
                            <div className="relative inline-block">
                              <code className="text-xs sm:text-sm bg-muted px-2 py-1 pr-8 rounded font-mono">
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
                                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-5 w-5 p-0 hover:bg-accent"
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                        {party.vcTool.toLowerCase() !== 'in_game' && !member.getVcId?.(party.vcTool.toLowerCase()) && member.isCurrentUser && (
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

        <Separator />

        <div className="text-center space-y-3">
          <Button 
            onClick={handleFinishEvaluation}
            disabled={isEvaluating}
            className="bg-secondary hover:bg-secondary/80"
            size="lg"
          >
            <LogOut className="h-4 w-4 mr-2" />
            {isEvaluating ? '評価中...' : 'プレイ終了（評価を終わる）'}
          </Button>
          
          <p className="text-xs text-muted-foreground">
            評価は相手に通知されず、次回以降のマッチング最適化のために使用されます
          </p>
          <p className="text-xs text-muted-foreground">
            {Object.values(evaluations).filter(rating => rating !== null).length}人のメンバーを評価済み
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
              className="bg-secondary hover:bg-secondary/80"
            >
              {isEvaluating ? '処理中...' : 'はい、終了する'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
