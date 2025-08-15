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
  Headset,
  Gamepad2
} from 'lucide-react';
import type { Party, User } from '@/types/schema';
import { GAME_PLAY_STYLES, ALL_AGE_STANCES, ALL_VC_TOOLS, GAME_RANK_INFO } from '@/lib/constants/masterData';

type PartyCardApexProps = {
  party: Party;
  users?: User[];
  currentUserId?: string;
  onJoin?: (partyId: string) => void;
  showJoinButton?: boolean;
  className?: string;
};

export default function PartyCardApex({
  party,
  users = [],
  currentUserId,
  onJoin,
  showJoinButton = true,
  className = ''
}: PartyCardApexProps) {
  const members = users.filter(user => party.memberIds.includes(user.id));
  const emptySlots = party.maxMembers - members.length;
  const isCurrentUserInParty = currentUserId && party.memberIds.includes(currentUserId);
  const isPartyFull = party.memberIds.length >= party.maxMembers;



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
  const getAgeStanceLabel = (ageStance: string) => {
    const stance = ALL_AGE_STANCES.find(a => a.id === ageStance);
    return stance ? stance.name : ageStance;
  };

  // プレイスタイルラベルの取得
  const getPlayStyleLabel = (styleId: string) => {
    const apexPlayStyles = GAME_PLAY_STYLES.find(game => game.gameId === "apex")?.playStyles || [];
    const playStyle = apexPlayStyles.find(s => s.id === styleId);
    return playStyle ? playStyle.name : styleId;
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
          <Badge 
            variant={party.requireFull ? "secondary" : "outline"}
            className={party.requireFull ? "bg-yellow-100 text-yellow-800 border-yellow-200" : "bg-orange-100 text-orange-800 border-orange-200"}
          >
            {party.requireFull ? 'フルパで成立' : '集まり次第'}
          </Badge>
          {showJoinButton && (
            <div>
              {isCurrentUserInParty ? (
                <Button variant="outline" size="sm" disabled className="bg-green-100 text-green-800 border-green-300 hover:bg-green-100">
                  参加中
                </Button>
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
            {members.map((member, index) => (
              <Link
                key={member.id}
                href={`/profile/${member.id}`}
                className="relative group"
              >
                <Avatar className="h-10 w-10 border-2 border-white">
                  <AvatarImage src={member.avatarUrl} alt={member.name} />
                  <AvatarFallback className="text-xs">
                    {member.name.slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                {index === 0 && (
                  <Crown className="absolute -top-1 -left-1 h-4 w-4 text-yellow-500 bg-white rounded-full p-0.5" />
                )}
              </Link>
            ))}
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
            <span>{party.memberIds.length}</span>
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
                <Badge variant="outline" className="text-[10px] sm:text-xs">
                  <div className="flex items-center gap-1">
                    {party.rankRange.length === 1 ? (
                      <>
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: rankColors[party.rankRange[0]] || '#gray' }}
                        />
                        <span>{getRankName(party.rankRange[0])}</span>
                      </>
                    ) : (
                      <>
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: rankColors[party.rankRange[0]] || '#gray' }}
                        />
                        <span>{getRankName(party.rankRange[0])}</span>
                        <span> ~ </span>
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: rankColors[party.rankRange[1]] || '#gray' }}
                        />
                        <span>{getRankName(party.rankRange[1])}</span>
                      </>
                    )}
                  </div>
                </Badge>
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
            <div className="flex items-center gap-1 sm:gap-2">
              {/* プレイスタイル */}
              {party.playStyle && (
                <Badge variant="outline" className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 bg-blue-50 text-blue-700 border-blue-200">
                  {getPlayStyleLabel(party.playStyle)}
                </Badge>
              )}

              {/* 年齢スタンス */}
              {party.ageStance && (
                <Badge variant="outline" className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 bg-green-50 text-green-700 border-green-200">
                  {getAgeStanceLabel(party.ageStance)}
                </Badge>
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
