'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Clock,
  Users,
  Crown,
  Headset,
  Gamepad2,
  Swords,
  Handshake,
  ShieldUser
} from 'lucide-react';
import type { Party, User } from '@/types/schema';
import { GAME_PLAY_STYLES, ALL_AGE_STANCES, ALL_VC_TOOLS, GAME_RANK_INFO } from '@/lib/constants/masterData';

type PartyCardApexProps = {
  party: Party;
  users?: User[];
  currentUserId?: string;
  onJoin?: (partyId: string) => void;
  onLeave?: (partyId: string) => void;
  showJoinButton?: boolean;
  className?: string;
};

export default function PartyCardApex({
  party,
  users = [],
  currentUserId,
  onJoin,
  onLeave,
  showJoinButton = true,
  className = ''
}: PartyCardApexProps) {
  // 参加者データの取得（party.members > users > 空配列の順で優先）
  const isPreview = party.id === 'preview-party';
  const allMembers = party.members || users || [];
  // leftAtがnullまたはundefinedのメンバーのみをカウント
  const activeMembers = allMembers.filter((member) => {
    // APIレスポンスの構造に合わせて型チェック
    if ('leftAt' in member && 'user' in member) {
      // PartyMember型の場合
      return member.user && (member.leftAt === null || member.leftAt === undefined);
    } else if ('leftAt' in member) {
      // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
      return (member.leftAt === null || member.leftAt === undefined);
    }
    return false;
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
    
    if (diffMinutes <= 7) return '今すぐ';
    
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

  // ランクの色定義
  const rankColors: { [key: string]: string } = {
    'Rookie': '#8B4513',
    'Bronze': '#A0522D',
    'Silver': '#C0C0C0',
    'Gold': '#FFD700',
    'Platinum': '#00CED1',
    'Diamond': '#4169E1',
    'Master': '#8A2BE2',
    'Predator': '#FF0000',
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

  // 年齢スタンスラベルの取得
  const getAgeGroupLabel = (ageGroup: string) => {
    const stance = ALL_AGE_STANCES.find(a => a.id === ageGroup);
    return stance ? stance.name : ageGroup;
  };

  // プレイスタイルラベルの取得
  const getStyleTagLabel = (styleId: string) => {
    const apexStyleTags = GAME_PLAY_STYLES.find(game => game.gameId === "apex")?.styleTags || [];
    const styleTag = apexStyleTags.find(s => s.id === styleId);
    return styleTag ? styleTag.name : styleId;
  };

  // VCツールラベルの取得
  const getVcToolLabel = (vcToolId: string) => {
    const vcTool = ALL_VC_TOOLS.find(v => v.id === vcToolId);
    return vcTool ? vcTool.name : vcToolId;
  };



  // ランクの日本語名を取得
  const getRankName = (rankId: string) => {
    const apexRankInfo = GAME_RANK_INFO.find(game => game.gameId === "apex")?.ranks || [];
    const rankInfo = apexRankInfo.find(r => r.id === rankId);
    return rankInfo ? rankInfo.name : rankId;
  };

  return (
    <Card className={`w-full hover:shadow-lg transition-shadow duration-200 ${className}`}>
      <CardHeader className="pt-2.5 px-4 pb-3">
        {/* ヘッダー: 開始時刻、成立条件、参加ボタン */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="h-4 w-4" />
            <span className="font-medium">{formatStartTime(party.startAt)}</span>
          </div>
          {party.requireFull && (
            <div className="flex items-center gap-1 text-sm text-blue-600 font-medium">
              <ShieldUser className="h-4 w-4" />
              <span>フルパで成立</span>
            </div>
          )}
          {showJoinButton && (
            <div className="flex gap-2">
              {isCurrentUserInParty ? (
                <>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled 
                    className="bg-white text-blue-600 border-blue-300 hover:bg-white relative overflow-hidden"
                    style={{
                      backgroundImage: `repeating-linear-gradient(
                        45deg,
                        transparent,
                        transparent 4px,
                        rgba(59, 130, 246, 0.1) 4px,
                        rgba(59, 130, 246, 0.1) 8px
                      )`
                    }}
                  >
                    参加中
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => onLeave?.(party.id)}
                    className="text-red-600 border-red-300 hover:bg-red-50"
                  >
                    {party.hostId === currentUserId ? '解散' : '退出'}
                  </Button>
                </>
              ) : isPartyFull ? (
                <Button variant="outline" size="sm" disabled>
                  満員
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => onJoin?.(party.id)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  参加する
                </Button>
              )}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-2.5 pt-0 space-y-1">
        {/* メンバー表示 */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {activeMembers.map((member, index) => {
              // APIレスポンスの構造に合わせてプロパティアクセス
              const userId = 'user' in member ? member.user?.id : member.id;
              const userName = 'user' in member ? member.user?.name : member.name;
              const userAvatarUrl = 'user' in member ? member.user?.avatarUrl : member.avatarUrl;
              
              if (!userId || !userName) return null;
              
              return (
                <Link
                  key={member.id}
                  href={`/profile/${userId}`}
                  className="relative group"
                >
                  <Avatar className="h-10 w-10 border-2 border-white">
                    <AvatarImage src={userAvatarUrl} alt={userName} />
                    <AvatarFallback className="text-xs">
                      {userName.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  {index === 0 && (
                    <Crown className="absolute -top-1 -left-1 h-4 w-4 text-yellow-500 bg-white rounded-full p-0.5" />
                  )}
                </Link>
              );
            })}
            {Array.from({ length: emptySlots }).map((_, index) => (
              <div
                key={`empty-${index}`}
                className="h-10 w-10 rounded-full border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center"
              >
                <Users className="h-4 w-4 text-gray-400" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <span>{activeMembers.length}</span>
            <span>/</span>
            <span>{party.maxMembers}</span>
          </div>
        </div>

        {/* 募集条件 */}
        <div className="space-y-1">
          {/* 1行目: ランクレンジ(左) VCツール(右) */}
          <div className="flex items-center justify-between">
            {/* ランクレンジ - 左寄せ */}
            <div className="flex-1">
              {party.type === 'RANK' && party.rankRange && party.rankRange.length > 0 && (
                <div className="flex items-center gap-1">
                  {party.rankRange.length === 1 || party.rankRange[0] === party.rankRange[1] ? (
                    // 単一ランクの場合
                    <>
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: rankColors[party.rankRange[0]] || '#gray' }}
                      />
                      <span className="text-xs text-gray-700">{getRankName(party.rankRange[0])}</span>
                    </>
                  ) : (
                    // ランクレンジの場合
                    <>
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: rankColors[party.rankRange[0]] || '#gray' }}
                      />
                      <span className="text-xs text-gray-700">{getRankName(party.rankRange[0])}</span>
                      <span className="text-xs text-gray-500 mx-1">〜</span>
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: rankColors[party.rankRange[1]] || '#gray' }}
                      />
                      <span className="text-xs text-gray-700">{getRankName(party.rankRange[1])}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* VCツール - 右寄せ固定 */}
            <div className="bg-gray-50 rounded-lg p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5">
              <div className="bg-white rounded-full p-1 sm:p-1.5 shadow-sm">
                <Headset className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-700" />
              </div>
              <span className="text-xs sm:text-sm text-gray-700">{getVcToolLabel(party.vcTool)}</span>
            </div>
          </div>

          {/* 2行目: プレイ傾向&年齢スタンス(左) デバイス(右) */}
          <div className="flex items-center justify-between">
            {/* プレイ傾向と年齢スタンス - 左寄せ */}
            <div className="flex items-center gap-4">
              {/* プレイスタイル */}
              {party.styleTags && party.styleTags.length > 0 && (
                <div className="flex items-center gap-1">
                  <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-700" />
                  <span className="text-xs sm:text-sm text-gray-700">{getStyleTagLabel(party.styleTags[0])}</span>
                </div>
              )}

              {/* 年齢スタンス */}
              {party.ageGroup && (
                <div className="flex items-center gap-1">
                  <Handshake className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-700" />
                  <span className="text-xs sm:text-sm text-gray-700">{getAgeGroupLabel(party.ageGroup)}</span>
                </div>
              )}
            </div>

            {/* デバイス - 右寄せ */}
            {party.acceptedDevices && party.acceptedDevices.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5">
                <div className="bg-white rounded-full p-1 sm:p-1.5 shadow-sm">
                  <Gamepad2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-700" />
                </div>
                <div className="flex gap-1">
                  {party.acceptedDevices?.map(device => {
                    const iconPath = getDeviceIcon(device);
                    return iconPath ? (
                      <Image key={device} src={iconPath} alt={device} width={14} height={14} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    ) : (
                      <span key={device} className="text-xs sm:text-sm text-gray-700">
                        {device.toUpperCase()}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* メッセージ */}
        {party.message && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">{party.message}</p>
          </div>
        )}



      </CardContent>
    </Card>
  );
}
