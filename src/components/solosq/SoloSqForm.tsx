'use client';

import { 
  Users, 
  Headset, 
  Gamepad2,
  Settings2,
  Shapes,
  Swords,
  Handshake,
  ShieldUser
} from 'lucide-react';
import Image from 'next/image';
import React, { useState, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react';

import RankRangeSlider from '@/components/game/RankRangeSlider';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RoleIcon, ValorantRoleIcon } from '@/components/ui/role-icons';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

import { useAuth } from '@/hooks/useAuth';
import { useGameMasterData } from '@/hooks/useGameMasterData';

interface SoloSqFormProps {
  gameId?: string;
  modeId?: string;
  onSubmit: (formData: SoloSqFormData) => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

export interface SoloSqFormData {
  gameId: string;
  modeId: string;
  maxMembers: number;
  rankRange: [number, number];
  acceptedDevices: string[];
  vcTool: string;
  styleTags: string[];
  ageGroup: string;
  roles: string[];
  startTime: string;
}

export interface SoloSqFormRef {
  triggerSubmit: () => void;
}

const SoloSqForm = forwardRef<SoloSqFormRef, SoloSqFormProps>(function SoloSqForm({ 
  gameId, 
  modeId, 
  onSubmit,
  onSubmittingChange: _onSubmittingChange 
}: SoloSqFormProps, ref) {
  const { userData } = useAuth();
  const { data: gameMasterData } = useGameMasterData();
  
  // ゲーム・モードごとの最大メンバー数を取得
  const getMaxMembersForGameMode = useCallback((gameId?: string, modeId?: string): number => {
    if (!gameId || !modeId || !gameMasterData) return 6;
    const maxMemberRule = gameMasterData.maxMembersRules?.find(
      rule => rule.gameId === gameId && rule.modeId === modeId
    );
    return maxMemberRule?.maxMembers || 6;
  }, [gameMasterData]);

  // ゲームに応じた初期メンバー数を取得
  const getDefaultMaxMembers = useCallback((gameId?: string, modeId?: string): number => {
    if (!gameId || !modeId) return 3;
    const maxForGameMode = getMaxMembersForGameMode(gameId, modeId);
    const maxMemberRule = gameMasterData.maxMembersRules?.find(
      rule => rule.gameId === gameId && rule.modeId === modeId
    );
    if (maxMemberRule?.defaultMaxMembers) {
      return Math.min(maxMemberRule.defaultMaxMembers, maxForGameMode);
    }
    return Math.min(3, maxForGameMode);
  }, [getMaxMembersForGameMode, gameMasterData]);

  // ゲームに応じたランク範囲を取得
  const getDefaultRankRange = useCallback((gameId?: string): [number, number] => {
    if (!gameId) return [0, 7];
    const gameRanks = gameMasterData.ranks?.filter(rank => rank.gameId === gameId).sort((a, b) => a.order - b.order) || [];
    const maxRankIndex = gameRanks.length - 1;
    return [0, maxRankIndex];
  }, [gameMasterData]);

  const defaultMaxMembers = getDefaultMaxMembers(gameId, modeId);
  
  // ランク情報があるゲームかチェック
  const hasRankInfo = gameId && gameMasterData && gameMasterData.ranks?.some(rank => rank.gameId === gameId);
  
  // ランクモードかチェック
  const isRankMode = modeId === 'rank';

  // ゲームごとのプレイスタイルを取得
  const playStyleOptions = useMemo(() => {
    if (!gameId) return [];
    return gameMasterData?.styleTags?.filter(tag => tag.gameId === gameId) || [];
  }, [gameMasterData, gameId]);

  // 初期値を取得（「おまかせ」と「誰でも歓迎」）
  const getDefaultStyleTag = useCallback((gameId?: string): string => {
    if (!gameId) return 'any';
    const options = gameMasterData?.styleTags?.filter(tag => tag.gameId === gameId) || [];
    const anyStyle = options.find(style => style.tagId === 'any');
    return anyStyle?.tagId || 'any';
  }, [gameMasterData]);

  // ユーザーのデバイスから初期値を取得する関数
  const getDefaultDevices = useCallback((): string[] => {
    if (!userData?.userDevice || !gameMasterData?.devices) return [];
    // ユーザーのデバイスがマスターデータに存在するかチェック
    const userDevice = userData.userDevice;
    const deviceExists = gameMasterData.devices.some(d => d.id === userDevice);
    if (deviceExists) {
      return [userDevice];
    }
    return [];
  }, [userData?.userDevice, gameMasterData?.devices]);

  const [formData, setFormData] = useState(() => ({
    maxMembers: defaultMaxMembers,
    vcTool: '',
    acceptedDevices: [] as string[], // 初期状態を空配列（後でuserDataから設定）
    styleTags: [getDefaultStyleTag(gameId)] as string[],
    ageGroup: 'any',
    roles: [] as string[],
    rankRange: getDefaultRankRange(gameId)
  }));

  // ユーザーのデバイスを初期値として設定（初回のみ）
  useEffect(() => {
    if (!userData?.userDevice) return;
    const defaultDevices = getDefaultDevices();
    if (defaultDevices.length > 0) {
      setFormData(prev => {
        // 既にデバイスが設定されている場合はスキップ
        if (prev.acceptedDevices.length > 0) return prev;
        return {
          ...prev,
          acceptedDevices: defaultDevices
        };
      });
    }
  }, [userData?.userDevice, getDefaultDevices]);

  // gameIdやmodeIdが変更された時にリセット
  useEffect(() => {
    if (!gameId || !modeId) return;
    
    const newDefaultMaxMembers = getDefaultMaxMembers(gameId, modeId);
    const newDefaultRankRange = getDefaultRankRange(gameId);
    const newDefaultStyleTag = getDefaultStyleTag(gameId);
    
    setFormData(prev => {
      // 値が実際に変わった場合のみ更新
      if (
        prev.maxMembers === newDefaultMaxMembers &&
        prev.rankRange[0] === newDefaultRankRange[0] &&
        prev.rankRange[1] === newDefaultRankRange[1] &&
        prev.styleTags[0] === newDefaultStyleTag &&
        prev.ageGroup === 'any' &&
        prev.roles.length === 0
      ) {
        return prev;
      }
      return {
        ...prev,
        maxMembers: newDefaultMaxMembers,
        rankRange: newDefaultRankRange,
        styleTags: [newDefaultStyleTag],
        ageGroup: 'any', // 年齢スタンスもリセット
        roles: [] // ゲームが変わったら役割をリセット
      };
    });
  }, [gameId, modeId, getDefaultMaxMembers, getDefaultRankRange, getDefaultStyleTag]);

  const [isMobile, setIsMobile] = useState(false);
  const [hasValidationError, setHasValidationError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // 画面サイズの監視
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // デバイスの追加/削除
  const toggleDevice = (device: string) => {
    setFormData(prev => ({
      ...prev,
      acceptedDevices: prev.acceptedDevices.includes(device)
        ? prev.acceptedDevices.filter(d => d !== device)
        : [...prev.acceptedDevices, device]
    }));
  };


  // ゲーム情報を取得
  const game = gameId ? gameMasterData?.games?.find(g => g.id === gameId) : null;
  const gameRoles = gameId && gameMasterData ? 
    gameMasterData.roles?.filter(role => role.gameId === gameId) ?? [] : [];

  // 役割の追加/削除
  const toggleRole = (role: string) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role]
    }));
  };

  const submitForm = useCallback(() => {
    // バリデーション
    const validationErrors = [];
    
    if (!gameId || !modeId) {
      validationErrors.push('ゲームとモードを選択してください');
    }
    
    if (!formData.vcTool) {
      validationErrors.push('VCツールが選択されていません');
    }

    if (formData.acceptedDevices.length === 0) {
      validationErrors.push('対応デバイスを最低1つ選択してください');
    }

    if (game?.requiresRoles && formData.roles.length === 0) {
      validationErrors.push('希望ロールを最低1つ選択してください');
    }

    const gameMode = gameMasterData?.modes?.find(m => m.gameId === gameId && m.modeId === modeId);
    if (gameMode?.requiresRankRange && isRankMode) {
      if (!formData.rankRange || formData.rankRange[0] === undefined || formData.rankRange[1] === undefined) {
        validationErrors.push('募集ランク帯が選択されていません');
      }
    }
    
    if (validationErrors.length > 0) {
      setErrorMessage(validationErrors.join('\n'));
      setHasValidationError(true);
      setTimeout(() => setHasValidationError(false), 5000);
      return;
    }

    // フォームデータを送信
    if (!gameId || !modeId) return;

    onSubmit({
      gameId,
      modeId,
      maxMembers: formData.maxMembers,
      rankRange: formData.rankRange,
      acceptedDevices: formData.acceptedDevices,
      vcTool: formData.vcTool,
      styleTags: formData.styleTags,
      ageGroup: formData.ageGroup,
      roles: formData.roles,
      startTime: 'now'
    });
  }, [gameId, modeId, formData, game, gameMasterData, isRankMode, onSubmit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitForm();
  };

  // ヘッダーのボタンから呼び出し可能にする
  useImperativeHandle(ref, () => ({
    triggerSubmit: submitForm
  }), [submitForm]);

  // 最大メンバー数はゲームごとのデフォルト値を自動適用（フルパ前提のため選択不要）

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Users className="h-5 w-5 text-secondary" />
          マッチング条件
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {errorMessage && hasValidationError && (
          <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-lg text-sm whitespace-pre-line">
            {errorMessage}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 募集ランク帯 - ランク情報があるゲームのランクモード時のみ表示 */}
          {hasRankInfo && isRankMode && (
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Settings2 className="h-4 w-4" />
                募集ランク帯
                <span className="text-[hsl(var(--state-error))] ml-1">*</span>
              </Label>
              <div className="flex justify-center">
                <div className="w-full max-w-md">
                  <RankRangeSlider
                    gameId={gameId || ''}
                    value={formData.rankRange}
                    onChange={(value) => setFormData(prev => ({ ...prev, rankRange: value }))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 希望ロール - ロールがあるゲームのみ表示 */}
          {gameRoles.length > 0 && (
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Shapes className="h-4 w-4" />
                希望ロール
                {game?.requiresRoles && <span className="text-[hsl(var(--state-error))] ml-1">*</span>}
              </Label>
              <div className={`grid gap-2 ${gameRoles.length <= 3 ? `grid-cols-${gameRoles.length}` : 'grid-cols-2'}`}>
                {gameRoles
                  .sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
                  .map((role) => {
                  const isSelected = formData.roles.includes(role.roleId);
                  return (
                    <Badge
                      key={role.id}
                      variant={isSelected ? "filterSelected" : "filter"}
                      className={`cursor-pointer ${isMobile ? 'px-2 py-1.5' : 'px-3 py-2'} flex items-center justify-center`}
                      onClick={() => toggleRole(role.roleId)}
                    >
                      {role.iconType === 'material' || role.iconType === 'svg' ? (
                        game?.roleIconType === 'valorant' ? (
                          <ValorantRoleIcon 
                            roleId={role.roleId} 
                            size={16}
                            className="mr-1" 
                          />
                        ) : (
                          <RoleIcon 
                            roleId={role.roleId} 
                            size={16}
                            className="mr-1" 
                          />
                        )
                      ) : (
                        <Image 
                          src={role.iconUrl || ''} 
                          alt={role.name} 
                          width={16} 
                          height={16} 
                          className={`${isMobile ? "h-3 w-3" : "h-4 w-4"} mr-1`} 
                        />
                      )}
                      <span className={isMobile ? "text-xs" : "text-sm"}>{role.name}</span>
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}

          {/* 最大メンバー数・成立条件 */}
          <div className="grid grid-cols-2 gap-4">
            {/* 最大メンバー数 */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Users className="h-4 w-4" />
                最大メンバー数
              </Label>
              <div className="flex items-center gap-2 px-3 py-2 bg-muted rounded-md border border-border">
                <span className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground`}>
                  {formData.maxMembers}人
                </span>
              </div>
            </div>

            {/* 成立条件 */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <ShieldUser className="h-4 w-4" />
                フルパーティで成立
              </Label>
              <div className="flex justify-center h-10">
                <Switch
                  checked={true}
                  disabled
                />
              </div>
            </div>
          </div>

          {/* VCツール */}
          <div className="space-y-2">
            <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
              <Headset className="h-4 w-4" />
              VCツール
              <span className="text-[hsl(var(--state-error))] ml-1">*</span>
            </Label>
            <Select 
              value={formData.vcTool} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, vcTool: value }))}
            >
              <SelectTrigger className={formData.vcTool === '' && hasValidationError ? 'border-[hsl(var(--state-error-border))]' : ''}>
                <SelectValue placeholder="VCツールを選択" />
              </SelectTrigger>
              <SelectContent>
                {gameMasterData?.vcTools?.map((vcTool) => (
                  <SelectItem key={vcTool.id} value={vcTool.id}>
                    {vcTool.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formData.vcTool === '' && hasValidationError && (
              <p className="text-[hsl(var(--state-error))] text-xs">
                VCツールが選択されていません
              </p>
            )}
          </div>

          {/* 対応デバイス */}
          <div className="space-y-2">
            <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
              <Gamepad2 className="h-4 w-4" />
              対応デバイス
              <span className="text-[hsl(var(--state-error))] ml-1">*</span>
            </Label>
            <div className={`flex flex-wrap gap-2 justify-center ${formData.acceptedDevices.length === 0 && hasValidationError ? 'border border-[hsl(var(--state-error-border))] rounded-lg p-2 bg-[hsl(var(--state-error-bg))]' : ''}`}>
              {gameMasterData?.devices?.map((device) => {
                const isSelected = formData.acceptedDevices.includes(device.id);
                return (
                  <Badge
                    key={device.id}
                    variant={isSelected ? "filterSelected" : "filter"}
                    className={`cursor-pointer ${isMobile ? 'px-2 py-1.5' : 'px-3 py-2'}`}
                    onClick={() => toggleDevice(device.id)}
                  >
                    <Image 
                      src={device.iconUrl} 
                      alt={device.name} 
                      width={16} 
                      height={16} 
                      className={`${isMobile ? "h-3 w-3" : "h-4 w-4"} mr-1`} 
                    />
                    <span className={isMobile ? "text-xs" : "text-sm"}>{device.name}</span>
                  </Badge>
                );
              })}
            </div>
            {formData.acceptedDevices.length === 0 && hasValidationError && (
              <p className="text-[hsl(var(--state-error))] text-xs text-center mt-1">
                対応デバイスを最低1つ選択してください
              </p>
            )}
          </div>

          {/* プレイスタイル・年齢スタンス */}
          <div className="grid grid-cols-2 gap-4">
            {/* プレイスタイル */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Swords className="h-4 w-4" />
                プレイスタイル
              </Label>
              <Select 
                value={formData.styleTags[0] || ''} 
                onValueChange={(value) => setFormData(prev => ({ 
                  ...prev, 
                  styleTags: value ? [value] : [] 
                }))}
              >
                <SelectTrigger className={`${isMobile ? "text-xs" : "text-sm"}`}>
                  <SelectValue placeholder={isMobile ? "スタイル選択" : "プレイスタイルを選択"} />
                </SelectTrigger>
                <SelectContent>
                  {playStyleOptions
                    .sort((a, b) => (a.order || 999) - (b.order || 999))
                    .map((style) => (
                    <SelectItem key={style.id} value={style.tagId}>
                      {style.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 年齢スタンス */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Handshake className="h-4 w-4" />
                年齢スタンス
              </Label>
              <Select 
                value={formData.ageGroup} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, ageGroup: value }))}
              >
                <SelectTrigger className={`${isMobile ? "text-xs" : "text-sm"}`}>
                  <SelectValue placeholder={isMobile ? "年齢選択" : "年齢スタンスを選択"} />
                </SelectTrigger>
                <SelectContent>
                  {gameMasterData?.ageGroups?.map(stance => (
                    <SelectItem key={stance.id} value={stance.id}>
                      {stance.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
});

SoloSqForm.displayName = 'SoloSqForm';

export default SoloSqForm;

