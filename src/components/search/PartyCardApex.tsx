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
  Mic,
  CheckCircle,
  XCircle
} from 'lucide-react';
import type { Party, User } from '@/types/schema';
import { ALL_PLAY_STYLES, ALL_AGE_STANCES, ALL_VC_TOOLS, APEX_RANK_INFO } from '@/lib/constants/masterData';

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



  // 開始時刻のフォーマット
  const formatStartTime = (startAt: string) => {
    const date = new Date(startAt);
    const now = new Date();
    const diffHours = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60));

    if (diffHours < 1) return '今すぐ';
    if (diffHours < 24) return `${diffHours}時間後`;
    return date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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
    const playStyle = ALL_PLAY_STYLES.find(s => s.id === styleId);
    return playStyle ? playStyle.name : styleId;
  };

  // VCツールラベルの取得
  const getVcToolLabel = (vcToolId: string) => {
    const vcTool = ALL_VC_TOOLS.find(v => v.id === vcToolId);
    return vcTool ? vcTool.name : vcToolId;
  };

  // ランクの日本語名を取得
  const getRankName = (rankId: string) => {
    const rankInfo = APEX_RANK_INFO.find(r => r.id === rankId);
    return rankInfo ? rankInfo.name : rankId;
  };

  return (
    <Card className={`w-full max-w-md hover:shadow-lg transition-shadow duration-200 ${className}`}>
      <CardHeader className="pb-3">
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
                <Button variant="outline" size="sm" disabled>
                  <CheckCircle className="h-4 w-4 mr-1" />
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

      <CardContent className="space-y-4">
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
                  <Crown className="absolute -top-1 -right-1 h-4 w-4 text-yellow-500 bg-white rounded-full p-0.5" />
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
        <div className="space-y-2">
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
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-gray-500" />
              <div className="flex items-center gap-1">
                <span className="text-sm text-gray-600">{getVcToolLabel(party.vcTool)}</span>
              </div>
            </div>
          </div>

          {/* 2行目: プレイ傾向&年齢スタンス(左) デバイス(右) */}
          <div className="flex items-center justify-between">
            {/* プレイ傾向と年齢スタンス - 左寄せ */}
            <div className="flex items-center gap-1">
              {/* プレイスタイル */}
              {party.playStyle && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-700 border-blue-200">
                  {getPlayStyleLabel(party.playStyle)}
                </Badge>
              )}

              {/* 年齢スタンス */}
              {party.ageStance && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 bg-green-50 text-green-700 border-green-200">
                  {getAgeStanceLabel(party.ageStance)}
                </Badge>
              )}
            </div>

            {/* デバイス - 右寄せ */}
            {party.acceptedDevices && party.acceptedDevices.length > 0 && (
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-gray-500" />
                <div className="flex gap-1">
                  {party.acceptedDevices.map(device => {
                    const iconPath = getDeviceIcon(device);
                    return iconPath ? (
                      <Image key={device} src={iconPath} alt={device} width={16} height={16} className="h-4 w-4" />
                    ) : (
                      <Badge key={device} variant="outline" className="text-xs">
                        {device}
                      </Badge>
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
