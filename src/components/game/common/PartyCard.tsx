'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Clock, 
  Users, 
  Crown, 
  MessageSquare, 
  Headset, 
  Gamepad2,
  CheckCircle,
  XCircle,
  Swords,
  Handshake,
  ShieldUser
} from 'lucide-react';
import type { Party, User } from '@/types/schema';
import { GAME_PLAY_STYLES } from '@/lib/constants/masterData';
import { COLORS } from '@/lib/constants/colors';


type PartyCardProps = {
  party: Party;
  users?: User[]; // パーティメンバーのユーザー情報
  currentUserId?: string;
  onJoin?: () => void;
  onLeave?: (partyId: string) => void;
  showJoinButton?: boolean;
  className?: string;
};

export default function PartyCard({
  party,
  users = [],
  currentUserId,
  onJoin,
  onLeave,
  showJoinButton = true,
  className = '',
  isJoining = false
}: PartyCardProps) {
  // 参加者データの取得（party.members > users > 空配列の順で優先）
  const isPreview = party.id === 'preview-party';
  const allMembers = party.members || users || [];
  
  // leftAtがnullまたはundefinedのメンバーのみをカウントし、ホストを先頭にソート
  const activeMembers = allMembers
    .filter((member) => {
      // APIレスポンスの構造に合わせて型チェック
      if ('leftAt' in member && 'user' in member) {
        // PartyMember型の場合
        return member.user && (member.leftAt === null || member.leftAt === undefined);
      } else if ('leftAt' in member) {
        // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
        return (member.leftAt === null || member.leftAt === undefined);
      }
      return false;
    })
    .sort((a, b) => {
      // ホストを先頭にソート
      const aUserId = 'user' in a ? a.user?.id : a.id;
      const bUserId = 'user' in b ? b.user?.id : b.id;
      
      if (aUserId === party.hostId) return -1;
      if (bUserId === party.hostId) return 1;
      return 0;
    });
  const emptySlots = party.maxMembers - activeMembers.length;
  const isCurrentUserInParty = currentUserId && (
    isPreview || 
    party.hostId === currentUserId || 
    allMembers.some((member) => {
      // APIレスポンスの構造に合わせて型チェック
      if ('leftAt' in member && 'user' in member) {
        // PartyMember型の場合
        return member.user && 
          member.user.id === currentUserId && 
          (member.leftAt === null || member.leftAt === undefined);
      } else if ('leftAt' in member && 'id' in member) {
        // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
        return member.id === currentUserId && 
          (member.leftAt === null || member.leftAt === undefined);
      }
      return false;
    })
  );
  const isPartyFull = activeMembers.length >= party.maxMembers;

  // 開始時刻のフォーマット（15分刻み）
  const formatStartTime = (startAt: string) => {
    const date = new Date(startAt);
    const now = new Date();
    const diffMinutes = Math.floor((date.getTime() - now.getTime()) / (1000 * 60));
    
    if (diffMinutes <= 0) return '今すぐ';
    
    // 15分刻みの時刻表示 (例: 7:15, 14:30)
    const hours = date.getHours();
    const minutes = date.getMinutes();
    
    // 15分刻みに丸める
    const roundedMinutes = Math.round(minutes / 15) * 15;
    let finalHours = hours;
    let finalMinutes = roundedMinutes;
    
    // 60分になった場合は1時間繰り上げ
    if (finalMinutes >= 60) {
      finalHours += 1;
      finalMinutes = 0;
    }
    
    // 24時間を超えた場合は日付表示
    if (finalHours >= 24) {
      return date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    
    return `${finalHours}:${finalMinutes.toString().padStart(2, '0')}`;
  };







  // デバイスアイコンの取得
  const getDeviceIcon = (device: string) => {
    const mapping: { [key: string]: string } = {
      pc: '/assets/icons/devices/PC.png',
      ps: '/assets/icons/devices/PS.png',
      switch: '/assets/icons/devices/Switch.png',
      xbox: '/assets/icons/devices/Xbox.png',
    };
    return mapping[device.toLowerCase()] || null;
  };

  // ランク色の取得
  const getRankColor = (rank: string) => {
    const rankColors: { [key: string]: string } = {
      'Rookie': COLORS.ranks.rookie,
      'Bronze': COLORS.ranks.bronze,
      'Silver': COLORS.ranks.silver,
      'Gold': COLORS.ranks.gold,
      'Platinum': COLORS.ranks.platinum,
      'Diamond': COLORS.ranks.diamond,
      'Master': COLORS.ranks.master,
      'Predator': COLORS.ranks.predator,
      'Iron': COLORS.ranks.iron,
      'Ascendant': COLORS.ranks.ascendant,
      'Immortal': COLORS.ranks.immortal,
      'Radiant': COLORS.ranks.radiant,
      'Copper': COLORS.ranks.copper,
      'Emerald': COLORS.ranks.emerald,
      'Champion': COLORS.ranks.champion,
      'Grandmaster': COLORS.ranks.grandmaster,
      'Top 500': COLORS.ranks.top500,
    };
    return rankColors[rank] || COLORS.text.muted;
  };

  // 年齢ラベルの取得
  const getAgeLabel = (ageGroup: string) => {
    const ageLabels: { [key: string]: string } = {
      '10s': '10代',
      '20s': '20代',
      '30s': '30代',
    };
    return ageLabels[ageGroup] || ageGroup;
  };

  return (
    <Card className={`w-full max-w-md hover:shadow-lg transition-shadow duration-200 ${className}`}>
      <CardHeader className="pt-2.5 px-4 pb-3">
        {/* ヘッダー: 開始時刻とパーティタイプ */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span className="font-medium">{formatStartTime(party.startAt)}</span>
          </div>
          {party.requireFull && (
            <div className="flex items-center gap-1 text-sm text-secondary font-medium">
              <ShieldUser className="h-4 w-4" />
              <span>フルパで成立</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-2.5 pt-0 space-y-1">
        {/* メンバー表示 */}
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {activeMembers.map((member) => {
              // APIレスポンスの構造に合わせてプロパティアクセス
              const userId = 'user' in member ? member.user?.id : member.id;
              const userDisplayId = 'user' in member ? member.user?.displayID : member.displayID;
              const userName = 'user' in member ? member.user?.name : member.name;
              const userAvatarUrl = 'user' in member ? member.user?.avatarUrl : member.avatarUrl;
              
              if (!userId || !userName) return null;
              
              return (
                <Link
                  key={member.id}
                  href={`/profile/${userDisplayId || userId}`}
                  className="relative group"
                >
                  <Avatar className="h-10 w-10 border-2 border-white">
                    <AvatarImage src={userAvatarUrl} alt={userName} />
                    <AvatarFallback className="text-xs">
                      {userName.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  {userId === party.hostId && (
                    <Crown className="absolute -top-1 -right-1 h-4 w-4 text-yellow-500 bg-card-highlight rounded-full p-0.5" />
                  )}
                </Link>
              );
            })}
            {Array.from({ length: emptySlots }).map((_, index) => (
              <div
                key={`empty-${index}`}
                className="h-10 w-10 rounded-full border-2 border-dashed border-border bg-muted flex items-center justify-center"
              >
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span>{activeMembers.length}</span>
            <span>/</span>
            <span>{party.maxMembers}</span>
          </div>
        </div>

        {/* 募集条件 */}
        <div className="space-y-1">
          {/* デバイス */}
          {party.acceptedDevices && party.acceptedDevices.length > 0 && (
            <div className="bg-muted rounded-lg p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5">
                              <div className="bg-card-inner rounded-full p-1 sm:p-1.5 shadow-sm">
                <Gamepad2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
              </div>
              <div className="flex gap-1">
                {party.acceptedDevices?.map(device => {
                  const iconPath = getDeviceIcon(device);
                  return iconPath ? (
                    <Image key={device} src={iconPath} alt={device} width={14} height={14} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  ) : (
                    <span key={device} className="text-xs sm:text-sm text-foreground">
                      {device.toUpperCase()}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

                    {/* VCツール */}
          <div className="bg-muted rounded-lg p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5">
            <div className="bg-card-inner rounded-full p-1 sm:p-1.5 shadow-sm">
              <Headset className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
            </div>
            <div className="flex gap-1">
              <span className="text-xs sm:text-sm text-foreground">{party.vcTool}</span>
            </div>
          </div>

          {/* ランク表示 */}
          {party.type === 'RANK' && party.rankRange && party.rankRange.length > 0 && (
            <div className="flex items-center gap-1">
              {party.rankRange.length === 1 || party.rankRange[0] === party.rankRange[1] ? (
                // 単一ランクの場合
                <>
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: getRankColor(party.rankRange[0]) }}
                  />
                  <span className="text-xs text-foreground">{party.rankRange[0]}</span>
                </>
              ) : (
                // ランクレンジの場合
                <>
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: getRankColor(party.rankRange[0]) }}
                  />
                  <span className="text-xs text-foreground">{party.rankRange[0]}</span>
                  <span className="text-xs text-muted-foreground mx-1">〜</span>
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: getRankColor(party.rankRange[1]) }}
                  />
                  <span className="text-xs text-foreground">{party.rankRange[1]}</span>
                </>
              )}
            </div>
          )}

          {/* 役割表示 */}
          {party.roles && Array.isArray(party.roles) && party.roles.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {party.roles.map((roleDef: { role: string; max: number }, index: number) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {roleDef.role} ({roleDef.max}人)
                </Badge>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {/* プレイスタイル */}
            {party.styleTags && party.styleTags.length > 0 && (
              <div className="flex items-center gap-1">
                <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
                <span className="text-xs sm:text-sm text-foreground">
                  {(() => {
                    // プレイスタイルIDから名前を取得
                    const styleTagId = party.styleTags[0];
                    const styleTag = GAME_PLAY_STYLES
                      .flatMap(game => game.styleTags)
                      .find(style => style.id === styleTagId);
                    return styleTag?.name || styleTagId;
                  })()}
                </span>
              </div>
            )}

            {/* 年齢スタンス */}
            {party.ageGroup && (
              <div className="flex items-center gap-1">
                <Handshake className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
                <span className="text-xs sm:text-sm text-foreground">{getAgeLabel(party.ageGroup)}</span>
              </div>
            )}
          </div>
        </div>

        {/* メッセージ */}
        {party.message && (
          <div className="flex items-start gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-sm text-foreground line-clamp-2">{party.message}</p>
          </div>
        )}

        {/* 参加・退出ボタン */}
        <div className={`flex justify-end gap-2 ${!showJoinButton ? 'invisible' : ''}`}>
          {isCurrentUserInParty ? (
            <Button 
              variant="outline" 
              size="sm" 
              disabled 
              className="bg-card text-secondary border-secondary hover:bg-card relative overflow-hidden"
              style={{
                backgroundImage: `repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 4px,
                  rgba(0, 122, 255, 0.1) 4px,
                  rgba(0, 122, 255, 0.1) 8px
                )`
              }}
            >
              <CheckCircle className="h-4 w-4 mr-1 text-secondary" />
              参加中
            </Button>
          ) : isPartyFull ? (
            <Button variant="outline" size="sm" disabled>
              <XCircle className="h-4 w-4 mr-1" />
              満員
            </Button>
          ) : (
            <Button 
              size="sm" 
              onClick={onJoin}
              disabled={isJoining}
              className="bg-secondary hover:bg-secondary/80"
            >
              {isJoining ? '参加中...' : '参加する'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
