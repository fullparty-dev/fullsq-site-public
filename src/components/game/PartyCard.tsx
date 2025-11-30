'use client';

import { 
  Clock, 
  Users, 
  Headset, 
  Gamepad2,
  Swords,
  Handshake,
  ShieldUser
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';

import { MemberAvatar } from '@/components/ui/member-avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { RoleIcon, ValorantRoleIcon } from '@/components/ui/role-icons';
import { SoloSqIcon } from '@/components/ui/solosq-icon';
import { useGameMasterData } from '@/hooks/useGameMasterData';
import type { PartyCardProps } from '@/types/schema';
// colors.tsは削除され、globals.cssで一元管理



// UI固有のPropsを拡張
interface PartyCardUIProps extends PartyCardProps {
  className?: string;
  previewRoles?: string[]; // プレビュー用のロール選択
  isJoinPreview?: boolean; // 参加確認モーダル用のプレビューフラグ
  currentUserId?: string; // 現在のユーザーID
  onMemberClick?: (memberId: string, isCompanion: boolean, companionIndex?: number | null) => void; // メンバーアイコンクリックハンドラー
  selectedMemberId?: string | null; // 選択中のメンバーID
}

const PartyCard = React.memo(function PartyCard({
  party,
  onJoinParty,
  className = '',
  previewRoles: _previewRoles = [],
  currentUserId,
  onMemberClick,
  selectedMemberId
}: PartyCardUIProps) {
  const { data: gameMasterData } = useGameMasterData();

  // ゲーム関連データは静的ファイルから直接取得されるため、常に利用可能
  
  // 参加者データの取得（party.members > 空配列の順で優先）
  const allMembers: Array<{ 
    id: string; 
    userId: string; 
    isCompanion?: boolean;
    companionIndex?: number | null;
    representativeMemberId?: string | null;
    roles?: string[];
    user: { id: string; name: string; displayID: string; avatarUrl?: string } 
  }> = party.members || [];
  
  // leftAtがnullまたはundefinedのメンバーのみをカウントし、代表者と仲間に分ける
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
      // leftAtフィールドが存在しない場合はアクティブとみなす（プレビュー用）
      return true;
    });

  // 代表者と仲間に分ける
  const representatives = activeMembers.filter(m => !m.isCompanion);
  const companions = activeMembers.filter(m => m.isCompanion);

  // 代表者ごとに仲間をグループ化し、表示用のメンバーリストを作成
  // 代表者とその仲間を順番に並べる（代表者 → 仲間1 → 仲間2...）
  const displayMembers: Array<{
    member: typeof activeMembers[0];
    displayName: string;
    isCompanion: boolean;
  }> = [];

  // 代表者を先に処理（ホストを先頭に）
  const sortedRepresentatives = [...representatives].sort((a, b) => {
    const aUserId = a.user?.id || a.id;
    const bUserId = b.user?.id || b.id;
    
    if (aUserId === party.hostId) return -1;
    if (bUserId === party.hostId) return 1;
    return 0;
  });

  sortedRepresentatives.forEach(representative => {
    // 代表者を追加
    displayMembers.push({
      member: representative,
      displayName: representative.user?.name || '',
      isCompanion: false
    });

    // この代表者の仲間を追加
    const representativeCompanions = companions
      .filter(c => c.representativeMemberId === representative.id)
      .sort((a, b) => (a.companionIndex || 0) - (b.companionIndex || 0));
    
    representativeCompanions.forEach(companion => {
      const representativeName = representative.user?.name || '';
      displayMembers.push({
        member: companion,
        displayName: `${representativeName}の仲間${companion.companionIndex}`,
        isCompanion: true
      });
    });
  });

  // 参加確認モーダル用のプレビューメンバー
  const previewMembers = displayMembers;

  // メンバー数（代表者+仲間）を計算
  const totalMemberCount = displayMembers.length;
  
  const emptySlots = party.maxMembers - totalMemberCount;
  const isCurrentUserInParty = currentUserId ? displayMembers.some(({ member }) => {
    const userId = member.user?.id || member.id;
    return userId === currentUserId && !member.isCompanion; // 代表者のみチェック
  }) : false;
  const isPartyFull = totalMemberCount >= party.maxMembers;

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







  // デバイス情報の取得（マスターデータから）
  const getDeviceInfo = (deviceId: string) => {
    if (!gameMasterData) return null;
    const device = gameMasterData.devices.find(d => d.id === deviceId);
    return device || null;
  };

  // ランク色の取得
  const getRankColor = (rank: string) => {
    const rankInfo = getRankInfo(rank);
    return rankInfo?.color || 'hsl(var(--theme-muted-foreground))';
  };

  // ランク情報の取得
  const getRankInfo = (rankId: string) => {
    if (!gameMasterData) return null;
    // idまたはrankIdで検索（互換性のため両方対応）
    const rankInfo = gameMasterData.ranks?.find(rank => rank.id === rankId || rank.rankId === rankId);
    return rankInfo;
  };

  // VCツール情報の取得
  const getVcToolInfo = (vcToolId: string) => {
    if (!gameMasterData) return null;
    const vcTool = gameMasterData.vcTools.find(vc => vc.id === vcToolId);
    return vcTool;
  };

  // 年齢スタンス情報の取得
  const getAgeStanceInfo = (ageGroup: string) => {
    if (!gameMasterData) return null;
    const stance = gameMasterData.ageGroups.find(age => age.id === ageGroup);
    return stance;
  };

  // プレイスタイル情報の取得
  const getStyleInfo = (styleId: string) => {
    if (!gameMasterData) return null;
    // idまたはtagIdで検索（互換性のため両方対応）
    const styleInfo = gameMasterData.styleTags?.find(style => style.id === styleId || style.tagId === styleId);
    return styleInfo;
  };

  // 年齢スタンスラベルの取得
  const getAgeGroupLabel = (ageGroup: string) => {
    const stance = getAgeStanceInfo(ageGroup);
    return stance ? stance.name : ageGroup;
  };

  // プレイスタイルラベルの取得
  const getStyleTagLabel = (styleId: string) => {
    const styleInfo = getStyleInfo(styleId);
    return styleInfo ? styleInfo.name : styleId;
  };

  // VCツールラベルの取得
  const getVcToolLabel = (vcToolId: string) => {
    const vcTool = getVcToolInfo(vcToolId);
    return vcTool ? vcTool.name : vcToolId;
  };

  // ランクの日本語名を取得
  const getRankName = (rankId: string) => {
    const rankInfo = getRankInfo(rankId);
    return rankInfo ? rankInfo.name : rankId;
  };

  // ロールアイコンのURLを取得
  const getRoleIconUrl = (roleId: string) => {
    const roleInfo = getRoleInfo(roleId);
    return roleInfo?.iconUrl || '/assets/icons/roles/default.png';
  };

  // ロール名を取得
  const getRoleName = (roleId: string) => {
    const roleInfo = getRoleInfo(roleId);
    return roleInfo ? roleInfo.name : roleId;
  };

  // ロール情報を取得
  const getRoleInfo = (roleId: string) => {
    if (!gameMasterData) return null;
    // idまたはroleIdで検索（互換性のため両方対応）
    const roleInfo = gameMasterData.roles?.find(role => role.id === roleId || role.roleId === roleId);
    return roleInfo;
  };

  // ロールを表示順序でソートする関数
  const sortRolesByDisplayOrder = (roles: string[]) => {
    return roles.sort((a, b) => {
      const roleA = getRoleInfo(a);
      const roleB = getRoleInfo(b);
      const orderA = roleA?.displayOrder || 999;
      const orderB = roleB?.displayOrder || 999;
      return orderA - orderB;
    });
  };

  // ロールアイコンを表示する関数（バッジなし）
  const renderRoleIcon = (userRole: string) => {
    const roleInfo = getRoleInfo(userRole);
    // roleIdを取得（cuidの場合はroleIdに変換）
    const roleId = roleInfo?.roleId || userRole;
    
    if (roleInfo?.iconType === 'material' || roleInfo?.iconType === 'svg') {
      // ゲーム情報を取得してロールアイコンタイプを確認
      const roleGameId = roleInfo?.gameId;
      const roleGame = gameMasterData.games?.find(g => g.id === roleGameId);
      
      if (roleGame?.roleIconType === 'valorant') {
        return (
          <ValorantRoleIcon 
            roleId={roleId} 
            size={12}
            className="text-foreground" 
          />
        );
      } else {
        return (
          <RoleIcon 
            roleId={roleId} 
            size={12}
            className="text-foreground" 
          />
        );
      }
    } else {
      return (
        <Image 
          src={getRoleIconUrl(userRole)} 
          alt={getRoleName(userRole)} 
          width={12} 
          height={12} 
        />
      );
    }
  };

  return (
    <Card className={`w-full hover:shadow-lg transition-shadow duration-200 ${className}`}>
      <CardHeader className="pt-2.5 px-4 pb-3">
        {/* ヘッダー: 開始時刻、成立条件、参加ボタン */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span className="font-medium">{formatStartTime(party.startAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            {Boolean(party.requireFull || party.isSoloSq) && (
              <div className="flex items-center gap-1 text-sm text-foreground font-medium">
                <ShieldUser className="h-4 w-4" />
                <span>フルパで成立</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {isCurrentUserInParty ? (
              <Button 
                variant="outline" 
                size="sm" 
                disabled 
                className="bg-card text-[hsl(var(--ui-white))] border-secondary hover:bg-card relative overflow-hidden"
                style={{
                  backgroundImage: `repeating-linear-gradient(
                    45deg,
                    transparent,
                    transparent 4px,
                    hsl(var(--theme-accent)) 4px,
                    hsl(var(--theme-accent)) 8px
                  )`
                }}
              >
                参加中
              </Button>
            ) : isPartyFull ? (
              <Button variant="outline" size="sm" disabled>
                満員
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => onJoinParty?.(party.id)}
                disabled={!onJoinParty}
                className="bg-secondary hover:bg-secondary/80 border border-amber-400/80"
              >
                参加する
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-2.5 pt-0 space-y-1">
        {/* メンバー表示 */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {previewMembers.map(({ member, displayName, isCompanion }) => {
              // メンバーの情報を取得
              const userId = member.user?.id || member.id;
              const userDisplayId = member.user?.displayID || '';
              const userName = displayName;
              // 仲間の場合は代表者のアイコンを使用
              const userAvatarUrl = isCompanion 
                ? (representatives.find(r => r.id === member.representativeMemberId)?.user?.avatarUrl || member.user?.avatarUrl)
                : member.user?.avatarUrl;
              const userRoles: string[] = member.roles || [];
              
              if (!userId || !userName) return null;
              
              // 選択中のメンバーかどうかを判定
              const isSelected = selectedMemberId === member.id || 
                (selectedMemberId === 'representative' && !isCompanion && userId === party.hostId) ||
                (selectedMemberId?.startsWith('companion-') && isCompanion && member.companionIndex && 
                 selectedMemberId === `companion-${member.companionIndex}`);
              
              return (
                <div key={member.id} className="flex flex-col items-center gap-1">
                  <div className="relative group">
                    {onMemberClick ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (isCompanion && member.companionIndex) {
                            onMemberClick(member.id, true, member.companionIndex);
                          } else if (!isCompanion) {
                            onMemberClick(member.id, false);
                          }
                        }}
                        className={`block transition-all ${
                          isSelected 
                            ? 'ring-2 ring-red-500 rounded-full' 
                            : 'hover:opacity-80'
                        }`}
                      >
                        <MemberAvatar
                          avatarUrl={userAvatarUrl ?? null}
                          name={userName}
                          isCompanion={isCompanion}
                          companionIndex={member.companionIndex}
                          isHost={!isCompanion && userId === party.hostId}
                          showBorder={true}
                          size={40}
                        />
                      </button>
                    ) : (
                      <Link
                        href={isCompanion ? '#' : `/profile/${userDisplayId || userId}`}
                        className={isCompanion ? 'block cursor-default' : 'block'}
                        {...(isCompanion ? { onClick: (e: React.MouseEvent<HTMLAnchorElement>) => e.preventDefault() } : {})}
                      >
                        <MemberAvatar
                          avatarUrl={userAvatarUrl ?? null}
                          name={userName}
                          isCompanion={isCompanion}
                          companionIndex={member.companionIndex ?? null}
                          isHost={!isCompanion && userId === party.hostId}
                          onClick={isCompanion ? undefined : () => { window.location.href = `/profile/${userDisplayId || userId}`; }}
                          size={40}
                        />
                      </Link>
                    )}
                  </div>
                  {/* ロールアイコン - ユーザーアイコンの下に表示 */}
                  {userRoles.length > 0 && (
                    <div className="flex justify-center">
                      {(() => {
                        const sortedRoles = sortRolesByDisplayOrder([...userRoles]);
                        if (sortedRoles.length === 1) {
                          const firstRole = sortedRoles[0];
                          if (!firstRole) return null;
                          return (
                            // 1個の場合は横並び
                            <div className="flex items-center gap-1">
                              {renderRoleIcon(firstRole)}
                            </div>
                          );
                        } else if (sortedRoles.length === 2) {
                          return (
                            // 2個の場合は横並び
                            <div className="flex items-center gap-1">
                              {sortedRoles.map((userRole) => (
                                <div key={`role-${userRole}`}>
                                  {renderRoleIcon(userRole)}
                                </div>
                              ))}
                            </div>
                          );
                        } else {
                          return (
                            // 3個以上の場合は2段構成
                            <div className="flex flex-col gap-1">
                              {/* 1段目 */}
                              <div className="flex items-center gap-1 justify-center">
                                {sortedRoles.slice(0, Math.ceil(sortedRoles.length / 2)).map((userRole) => (
                                  <div key={`role-row1-${userRole}`}>
                                    {renderRoleIcon(userRole)}
                                  </div>
                                ))}
                              </div>
                              {/* 2段目 */}
                              <div className="flex items-center gap-1 justify-center">
                                {sortedRoles.slice(Math.ceil(sortedRoles.length / 2)).map((userRole) => (
                                  <div key={`role-row2-${userRole}`}>
                                    {renderRoleIcon(userRole)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                      })()}
                    </div>
                  )}
                  {/* 選択中のメンバーのロールアイコンの下に上向き矢印を表示（赤色） */}
                  {isSelected && selectedMemberId && (
                    <div className="flex justify-center mt-1">
                      <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-b-[12px] border-l-transparent border-r-transparent border-b-red-500"></div>
                    </div>
                  )}
                </div>
              );
            })}
            {Array.from({ length: emptySlots }, (_, index) => index).map((emptyIndex) => (
              <div
                key={`empty-slot-${emptyIndex}`}
                className="h-10 w-10 rounded-full border-2 border-dashed border-border bg-muted flex items-center justify-center"
              >
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span>{totalMemberCount}</span>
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
              {party.rankRange && party.rankRange.length > 0 && (
                <div className="flex items-center gap-1">
                  {party.rankRange.length === 1 || party.rankRange[0] === party.rankRange[1] ? (
                    // 単一ランクの場合
                    <>
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: getRankColor(party.rankRange[0] || '') }}
                      />
                      <span className="text-xs text-foreground">{getRankName(party.rankRange[0] || '')}</span>
                    </>
                  ) : (
                    // ランクレンジの場合
                    <>
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: getRankColor(party.rankRange[0] || '') }}
                      />
                      <span className="text-xs text-foreground">{getRankName(party.rankRange[0] || '')}</span>
                      <span className="text-xs text-muted-foreground mx-1">〜</span>
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: getRankColor(party.rankRange[1] || '') }}
                      />
                      <span className="text-xs text-foreground">{getRankName(party.rankRange[1] || '')}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* VCツール - 右寄せ固定 */}
            <div className="bg-muted rounded-lg p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5">
              <div className="bg-card-inner rounded-full p-1 sm:p-1.5 shadow-sm">
                <Headset className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
              </div>
              <div className="flex gap-1">
                <span className="text-xs sm:text-sm text-foreground">{getVcToolLabel(party.vcTool)}</span>
              </div>
            </div>
          </div>

          {/* 2行目: プレイ傾向&年齢スタンス(左) デバイス(右) */}
          <div className="flex items-center justify-between">
            {/* プレイ傾向と年齢スタンス - 左寄せ */}
            <div className="flex items-center gap-4">
              {/* プレイスタイル */}
              {party.styleTags && party.styleTags.length > 0 && (
                <div className="flex items-center gap-1">
                  <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
                  <span className="text-xs sm:text-sm text-foreground">{getStyleTagLabel(party.styleTags[0] || '')}</span>
                </div>
              )}

              {/* 年齢スタンス */}
              {party.ageGroup && (
                <div className="flex items-center gap-1">
                  <Handshake className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
                  <span className="text-xs sm:text-sm text-foreground">{getAgeGroupLabel(party.ageGroup)}</span>
                </div>
              )}
            </div>

            {/* デバイス - 右寄せ */}
            {party.acceptedDevices && party.acceptedDevices.length > 0 && (
              <div className="bg-muted rounded-lg p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5">
                <div className="bg-card-inner rounded-full p-1 sm:p-1.5 shadow-sm">
                  <Gamepad2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-foreground" />
                </div>
                <div className="flex gap-1">
                  {party.acceptedDevices?.map(deviceId => {
                    const deviceInfo = getDeviceInfo(deviceId);
                    return deviceInfo ? (
                      <Image key={deviceId} src={deviceInfo.iconUrl} alt={deviceInfo.name} width={14} height={14} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    ) : (
                      <span key={deviceId} className="text-xs sm:text-sm text-foreground">
                        {deviceId}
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
          <div className={party.message === 'SoloSq枠' 
            ? "bg-blue-500/10 border border-blue-500/30 rounded-lg p-3"
            : "bg-muted rounded-lg p-3"
          }>
            {party.message === 'SoloSq枠' ? (
              <div className="flex items-center gap-2">
                <SoloSqIcon scale={0.6} />
                <span className="text-xs sm:text-sm text-blue-500 font-medium">SoloSq枠</span>
              </div>
            ) : (
            <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">{party.message}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export default PartyCard;
