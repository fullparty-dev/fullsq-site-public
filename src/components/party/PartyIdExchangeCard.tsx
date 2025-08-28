'use client'


import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'

import { 
  Users, 
  Gamepad2, 
  Headset, 
  CheckCircle2, 
  User,
  Copy,
  Crown,
  LogOut
} from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import { COLORS } from '@/lib/constants/colors'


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
  partyCard?: React.ReactNode
  isEvaluating?: boolean
}

export default function PartyIdExchangeCard({ 
  party, 
  currentUserId,
  onLeaveParty,
  partyCard,
  isEvaluating = false
}: PartyIdExchangeCardProps) {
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

  // ホストのIDを取得
  const hostId = party.hostId

  // 表示用の成立判定（タイトル表示のみ）
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers

  // PartyStatusManagerで成立判定済みのため、ここでは常に表示する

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
                  <Avatar 
                    className="h-10 w-10 cursor-pointer"
                    onClick={() => window.location.href = `/profile/${member.displayID}`}
                  >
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

        {/* 退出ボタン */}
        <div className="text-center pt-4 border-t border-border">
          <Button 
            onClick={() => onLeaveParty(true)}
            disabled={isEvaluating}
            className="w-full"
            style={{ 
              backgroundColor: COLORS.secondary.main,
              borderColor: COLORS.secondary.main,
              color: COLORS.secondary.contrast
            }}
          >
            <LogOut className="h-4 w-4 mr-2" />
            {isEvaluating ? '処理中...' : 'プレイ終了'}
          </Button>
        </div>

        {/* パーティ詳細カード */}
        {partyCard}

      </CardContent>
    </Card>
  )
}
