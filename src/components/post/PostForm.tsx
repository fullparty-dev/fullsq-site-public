'use client';

import { 
  Users, 
  Headset, 
  Gamepad2, 
  MessageSquareText,
  Crown,
  ShieldUser,
  Swords,
  Handshake,
  Settings2,
  Shapes
} from 'lucide-react';
import Image from 'next/image';
import React, { useState, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';

import PartyCard from '@/components/game/PartyCard';
import RankRangeSlider from '@/components/game/RankRangeSlider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RoleIcon, ValorantRoleIcon } from '@/components/ui/role-icons';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { Party } from '@prisma/client';

import { useAuth } from '@/hooks/useAuth';
import { useGameMasterData } from '@/hooks/useGameMasterData';

import { getImageUrl } from '@/lib/constants/defaultImages';
import { supabase } from '@/lib/supabase';

interface PostFormProps {
  onSubmit: () => void;
  gameId?: string;
  modeId?: string;
  startTime?: string;
  onSubmittingChange?: (submitting: boolean) => void;
}

export interface PostFormRef {
  triggerPreview: () => void;
}

const PostForm = forwardRef<PostFormRef, PostFormProps>(({ onSubmit, gameId, modeId, startTime, onSubmittingChange }, ref) => {
  const { user, userData } = useAuth();
  const { data: gameMasterData } = useGameMasterData();
  // ゲーム・モードごとの最大メンバー数を取得
  const getMaxMembersForGameMode = useCallback((gameId?: string, modeId?: string): number => {
    if (!gameId || !modeId || !gameMasterData) return 6; // デフォルト値

    // 新しい構造化データを使用（型アサーション不要）
    const maxMemberRule = gameMasterData.maxMembersRules?.find(
      rule => rule.gameId === gameId && rule.modeId === modeId
    );
    return maxMemberRule?.maxMembers || 6;
  }, [gameMasterData]);

  // 最大メンバー数の選択肢を生成
  const getMaxMembersOptions = (gameId?: string, modeId?: string) => {
    const maxForGameMode = getMaxMembersForGameMode(gameId, modeId);
    const options = [];
    for (let i = 2; i <= maxForGameMode; i++) {
      options.push({ value: i, label: `${i}人` });
    }
    return options;
  };

  const maxMembersOptions = getMaxMembersOptions(gameId, modeId);
  
  // ゲームに応じた初期メンバー数を取得
  const getDefaultMaxMembers = useCallback((gameId?: string, modeId?: string): number => {
    if (!gameId || !modeId) return 3;
    
    const maxForGameMode = getMaxMembersForGameMode(gameId, modeId);
    
    // マスターデータから初期メンバー数を取得
    const maxMemberRule = gameMasterData.maxMembersRules?.find(
      rule => rule.gameId === gameId && rule.modeId === modeId
    );
    
    if (maxMemberRule?.defaultMaxMembers) {
      return Math.min(maxMemberRule.defaultMaxMembers, maxForGameMode);
    }
    
    // デフォルト値（設定がない場合）
    return Math.min(3, maxForGameMode);
  }, [getMaxMembersForGameMode, gameMasterData]);
  
  const defaultMaxMembers = getDefaultMaxMembers(gameId, modeId);

  // ゲームごとのプレイスタイルを取得
  const getPlayStylesForGame = (gameId?: string) => {
    if (!gameId) return [];
    // 新しい構造化データを使用
    return gameMasterData.styleTags?.filter(tag => tag.gameId === gameId) || [];
  };

  const playStyleOptions = getPlayStylesForGame(gameId);

  // ランク情報があるゲームかチェック
  const hasRankInfo = gameId && gameMasterData && gameMasterData.ranks?.some(rank => rank.gameId === gameId);
  
  // ランクモードかチェック
  const isRankMode = modeId === 'rank';

  // ゲームに応じたランク範囲を取得する関数
  const getDefaultRankRange = useCallback((gameId?: string): [number, number] => {
    if (!gameId) return [0, 7];
    // 新しい構造化データを使用（order順にソート）
    const gameRanks = gameMasterData.ranks?.filter(rank => rank.gameId === gameId).sort((a, b) => a.order - b.order) || [];
    const maxRankIndex = gameRanks.length - 1;
    return [0, maxRankIndex];
  }, [gameMasterData]);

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
    requireFull: false,
    vcTool: '',
    acceptedDevices: [] as string[], // 初期状態を空配列（後でuserDataから設定）
    styleTags: [getDefaultStyleTag(gameId)] as string[],
    ageGroup: 'any',
    message: '',
    roles: [] as string[],
    rankRange: getDefaultRankRange(gameId) // 動的な全ランク選択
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

  // gameIdやmodeIdが変更された時にmaxMembersとrankRangeを適切な値にリセット
  useEffect(() => {
    const newDefaultMaxMembers = getDefaultMaxMembers(gameId, modeId);
    const newDefaultRankRange = getDefaultRankRange(gameId);
    const newDefaultStyleTag = getDefaultStyleTag(gameId);
    setFormData(prev => ({
      ...prev,
      maxMembers: newDefaultMaxMembers,
      rankRange: newDefaultRankRange,
      styleTags: [newDefaultStyleTag],
      ageGroup: 'any' // 年齢スタンスもリセット
    }));
  }, [gameId, modeId, getDefaultMaxMembers, getDefaultRankRange, getDefaultStyleTag]);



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

  // ゲーム別の役割定義を取得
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

  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'success'; message: string } | null>(null);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [errorToastMessage, setErrorToastMessage] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [hasValidationError, setHasValidationError] = useState(false); // バリデーションエラーが発生したかどうか
  



  // 開始時刻をISO文字列として計算（プレビュー表示とAPI送信で共通利用）
  const getStartTimeIso = useCallback(() => {
    // 「今すぐ」または未指定の場合は現在時刻
    if (!startTime || startTime === 'now') {
      return new Date().toISOString();
    }
    
    // "HH:MM"形式の時間を現在の日付（クライアントローカル）に適用
    const [hStr, mStr] = startTime.split(':');
    const hours = Number(hStr ?? 0);
    const minutes = Number(mStr ?? 0);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);
    
    // 過去の時間の場合は翌日に設定
    if (startDate <= new Date()) {
      startDate.setDate(startDate.getDate() + 1);
    }
    
    // ローカル時間で指定した時刻をISO(UTC)に変換して返す
    return startDate.toISOString();
  }, [startTime]);

  // プレビュー用のパーティデータを生成
  const generatePreviewParty = (): Party => {
    
    // ランクIDを取得（実際のカードと同じ形式）
    const getRankIds = (): string[] => {
      if (!hasRankInfo || !isRankMode) return [];
      // 新しい構造化データを使用（order順にソート）
      const gameRanks = gameMasterData.ranks?.filter(rank => rank.gameId === gameId).sort((a, b) => a.order - b.order) || [];
      if (!gameRanks) return [];
      return formData.rankRange.map(index => gameRanks[index]?.rankId || '').filter(Boolean);
    };
    
    // ゲームタイプを適切に設定
    const getGameType = () => {
      return modeId || 'casual';
    };
    
    return {
      id: 'preview-party',
      hostId: user?.id || 'current-user',
      creatorId: user?.id || 'current-user',
      gameTitle: gameId || '',
      type: getGameType(),
      startAt: new Date(getStartTimeIso()),
      requireFull: formData.requireFull,
      maxMembers: formData.maxMembers,
      acceptedDevices: formData.acceptedDevices || [],
      rankRange: getRankIds(),
      vcTool: formData.vcTool || '',
      message: formData.message,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      endedAt: null,
      isFullConfirmed: false,
      partyStatus: 'open' as const,
      recruitmentStatus: 'available' as const,
      terminationReason: null,
      isRated: false,
      hasBeenEstablished: false,
      establishedAt: null,
      styleTags: formData.styleTags,
      ageGroup: formData.ageGroup || null,
      roles: formData.roles.length > 0 ? formData.roles : [],
      isSoloSq: false
    };
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // パーティ作成はDBに記録されるため、GA4イベント追跡は不要
    
    // バリデーションチェック
    const validationErrors = [];
    
    if (!formData.vcTool) {
      validationErrors.push('VCツールが選択されていません');
    }
    
    if (formData.styleTags.length === 0) {
      validationErrors.push('プレイスタイルが選択されていません');
    }
    
    if (!formData.ageGroup) {
      validationErrors.push('年齢スタンスが選択されていません');
    }

    if (formData.acceptedDevices.length === 0) {
      validationErrors.push('対応デバイスを最低1つ選択してください');
    }

    // ロールが必須のゲームの場合は希望ロールが必須
    if (game?.requiresRoles && formData.roles.length === 0) {
      validationErrors.push('希望ロールを最低1つ選択してください');
    }

    // ランクレンジが必須のモードの場合は必須
    const gameMode = gameMasterData?.modes?.find(m => m.gameId === gameId && m.modeId === modeId);
    if (gameMode?.requiresRankRange) {
      if (!formData.rankRange || formData.rankRange[0] === undefined || formData.rankRange[1] === undefined) {
        validationErrors.push('募集ランク帯が選択されていません');
      }
    }

    // メッセージのバリデーション
    const lines = formData.message.split('\n');
    if (lines.length > 4) {
      validationErrors.push('募集メッセージは4行以内で入力してください');
    }
    if (formData.message.length > 100) {
      validationErrors.push('募集メッセージは100字以内で入力してください');
    }
    
    if (validationErrors.length > 0) {
      setErrorToastMessage(validationErrors.join('\n'));
      setShowErrorToast(true);
      setHasValidationError(true); // バリデーションエラーが発生したことを記録
      // 3秒後に自動で非表示
      setTimeout(() => setShowErrorToast(false), 3000);
      return;
    }

    // バリデーション成功時はエラートーストを非表示
    setShowErrorToast(false);
    // プレビューモーダルを表示
    setShowPreviewModal(true);
  };

  const handleConfirmPost = async () => {
    setIsSubmitting(true);
    setSubmitStatus(null);
    onSubmittingChange?.(true); // 投稿処理開始を通知
    
    try {
      // Supabaseから認証トークンを取得
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        setErrorToastMessage('ログインが必要です');
        setShowErrorToast(true);
        setTimeout(() => setShowErrorToast(false), 3000);
        return;
      }

      // API呼び出し用のデータを準備
      // startTime には「投稿ヘッダーで選択した開始時刻」を
      // クライアントローカル時間に基づくISO文字列として渡す
      const postData = {
        gameId,
        modeId,
        maxMembers: formData.maxMembers,
        requireFull: formData.requireFull,
        vcTool: formData.vcTool,
        acceptedDevices: formData.acceptedDevices,
        styleTags: formData.styleTags,
        ageGroup: formData.ageGroup || undefined,
        message: formData.message,
        roles: formData.roles.length > 0 ? formData.roles : undefined,
        rankRange: hasRankInfo && isRankMode && gameMasterData ? formData.rankRange.map(index => {
          // 新しい構造化データを使用（order順にソート）
          const gameRanks = gameMasterData.ranks?.filter(rank => rank.gameId === gameId).sort((a, b) => a.order - b.order) || [];
          return gameRanks[index]?.rankId || '';
        }).filter(Boolean) : undefined,
        startTime: getStartTimeIso() // ISO形式の開始時間をAPIに送信
      };

      // パーティ作成APIを呼び出し
      const response = await fetch('/api/party/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(postData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || `パーティの作成に失敗しました (${response.status})`);
      }

      // 成功時の処理
      setSubmitStatus({ type: 'success', message: 'パーティを作成しました！募集が開始されました。' });
      
      // パーティ作成はDBに記録されるため、GA4イベント追跡は不要
      
      // 1.5秒後にモーダルを閉じてリダイレクト
      setTimeout(() => {
        setShowPreviewModal(false);
        onSubmit();
      }, 1500);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'パーティの作成に失敗しました';
      setErrorToastMessage(errorMessage);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 3000);
      
      // エラー時はモーダルを閉じて状態をリセット
      setShowPreviewModal(false);
      setSubmitStatus(null);
    } finally {
      setIsSubmitting(false);
      onSubmittingChange?.(false); // 投稿処理終了を通知
    }
  };

  const handleCancelPost = () => {
    setShowPreviewModal(false);
  };

  // ゲームが変更された時に役割をリセット
  React.useEffect(() => {
    setFormData(prev => ({
      ...prev,
      roles: [] // ゲームが変わったら役割をリセット
    }));
  }, [gameId]);

  // 画面サイズの監視
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // ヘッダーからの投稿ボタンクリック用
  useImperativeHandle(ref, () => ({
    triggerPreview: () => {
      // バリデーションチェック
      const validationErrors = [];
      
      if (!formData.vcTool) {
        validationErrors.push('VCツールが選択されていません');
      }
      
      if (formData.styleTags.length === 0) {
        validationErrors.push('プレイスタイルが選択されていません');
      }
      
      if (!formData.ageGroup) {
        validationErrors.push('年齢スタンスが選択されていません');
      }

      if (formData.acceptedDevices.length === 0) {
        validationErrors.push('対応デバイスを最低1つ選択してください');
      }

      // VALORANTとOW2の場合は希望ロールが必須
      if (game?.requiresRoles && formData.roles.length === 0) {
        validationErrors.push('希望ロールを最低1つ選択してください');
      }

      // ランクレンジが必須のモードの場合は必須
      const gameModeForValidation = gameMasterData?.modes?.find(m => m.gameId === gameId && m.modeId === modeId);
      if (gameModeForValidation?.requiresRankRange) {
        if (!formData.rankRange || formData.rankRange[0] === undefined || formData.rankRange[1] === undefined) {
          validationErrors.push('募集ランク帯が選択されていません');
        }
      }

      // メッセージのバリデーション
      const lines = formData.message.split('\n');
      if (lines.length > 4) {
        validationErrors.push('募集メッセージは4行以内で入力してください');
      }
      if (formData.message.length > 100) {
        validationErrors.push('募集メッセージは100字以内で入力してください');
      }
      
      if (validationErrors.length > 0) {
        setErrorToastMessage(validationErrors.join('\n'));
        setShowErrorToast(true);
        setHasValidationError(true); // バリデーションエラーが発生したことを記録
        // 3秒後に自動で非表示
        setTimeout(() => setShowErrorToast(false), 3000);
        return;
      }

      // バリデーション成功時はエラートーストを非表示
      setShowErrorToast(false);
      setShowPreviewModal(true);
    }
  }), [formData, gameId, modeId, game?.requiresRoles, gameMasterData?.modes]);

  // ゲーム関連データは静的ファイルから直接取得されるため、常に利用可能
  // 静的ファイルから直接取得されるため、常に利用可能

  return (
    <div className="max-w-2xl mx-auto p-2">
      {/* エラートーストポップアップ */}
      {showErrorToast && (
        <div className="fixed top-4 right-4 z-50 bg-destructive text-destructive-foreground px-4 py-3 rounded-lg shadow-lg max-w-sm transform transition-all duration-300 ease-in-out translate-x-0">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              {errorToastMessage.split('\n').map((line) => (
                <div key={`error-${line}`} className="text-sm">{line}</div>
              ))}
            </div>
            <button 
              onClick={() => setShowErrorToast(false)}
              className="text-destructive-foreground hover:opacity-70 ml-2"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Crown className="h-5 w-5 text-secondary" />
            パーティ設定
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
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
                  <span className="text-[hsl(var(--state-error))] ml-1">*</span>
                </Label>
                <div className={`grid gap-2 ${gameRoles.length <= 3 ? `grid-cols-${gameRoles.length}` : 'grid-cols-2'} ${formData.roles.length === 0 && hasValidationError ? 'border border-[hsl(var(--state-error-border))] rounded-lg p-2 bg-[hsl(var(--state-error-bg))]' : ''}`}>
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
                {formData.roles.length === 0 && hasValidationError && (
                  <p className="text-[hsl(var(--state-error))] text-xs">
                    希望ロールを最低1つ選択してください
                  </p>
                )}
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
                <Select 
                  value={formData.maxMembers.toString()} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, maxMembers: parseInt(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {maxMembersOptions.map(option => (
                      <SelectItem key={option.value} value={option.value.toString()}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 成立条件 */}
              <div className="space-y-2">
                <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                  <ShieldUser className="h-4 w-4" />
                  フルパーティで成立
                </Label>
                <div className="flex justify-center h-10">
                  <Switch
                    checked={formData.requireFull}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, requireFull: checked }))}
                  />
                </div>
              </div>
            </div>

            {/* VCツール */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Headset className="h-4 w-4" />
                VCツール
                                  <span className="text-[hsl(var(--state-error))]">*</span>
              </Label>
              <Select 
                value={formData.vcTool} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, vcTool: value }))}
              >
                <SelectTrigger className={!formData.vcTool && hasValidationError ? 'border-[hsl(var(--state-error-border))]' : ''}>
                  <SelectValue placeholder="ツールを選択" />
                </SelectTrigger>
                <SelectContent>
                  {gameMasterData.vcTools.map(tool => (
                    <SelectItem key={tool.id} value={tool.id}>
                      {tool.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!formData.vcTool && hasValidationError && (
                <p className="text-[hsl(var(--state-error))] text-xs">
                  VCツールを選択してください
                </p>
              )}
            </div>

                         {/* 募集デバイス */}
             <div className="space-y-2">
               <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                 <Gamepad2 className="h-4 w-4" />
                 募集デバイス
                 <span className="text-[hsl(var(--state-error))] ml-1">*</span>
               </Label>
                <div className={`flex flex-wrap gap-2 justify-center ${formData.acceptedDevices.length === 0 && hasValidationError ? 'border border-[hsl(var(--state-error-border))] rounded-lg p-2 bg-[hsl(var(--state-error-bg))]' : ''}`}>
                {gameMasterData.devices.map(device => {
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
                  最低1つのデバイスを選択してください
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
                  <span className="text-[hsl(var(--state-error))] ml-1">*</span>
                </Label>
                <Select 
                  value={formData.styleTags[0] || ''} 
                  onValueChange={(value) => setFormData(prev => ({ 
                    ...prev, 
                    styleTags: value ? [value] : [] 
                  }))}
                >
                  <SelectTrigger className={`${isMobile ? "text-xs" : "text-sm"} ${formData.styleTags.length === 0 && hasValidationError ? 'border-[hsl(var(--state-error-border))]' : ''}`}>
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
                {formData.styleTags.length === 0 && hasValidationError && (
                  <p className="text-[hsl(var(--state-error))] text-xs">
                    プレイスタイルを選択してください
                  </p>
                )}
              </div>

              {/* 年齢スタンス */}
              <div className="space-y-2">
                <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                  <Handshake className="h-4 w-4" />
                  年齢スタンス
                  <span className="text-[hsl(var(--state-error))] ml-1">*</span>
                </Label>
                <Select 
                  value={formData.ageGroup} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, ageGroup: value }))}
                >
                  <SelectTrigger className={`${isMobile ? "text-xs" : "text-sm"} ${!formData.ageGroup && hasValidationError ? 'border-[hsl(var(--state-error-border))]' : ''}`}>
                    <SelectValue placeholder={isMobile ? "年齢選択" : "年齢スタンスを選択"} />
                  </SelectTrigger>
                  <SelectContent>
                    {gameMasterData.ageGroups.map(stance => (
                      <SelectItem key={stance.id} value={stance.id}>
                        {stance.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!formData.ageGroup && hasValidationError && (
                  <p className="text-[hsl(var(--state-error))] text-xs">
                    年齢スタンスを選択してください
                  </p>
                )}
              </div>
            </div>

            {/* メッセージ */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <MessageSquareText className="h-4 w-4" />
                募集メッセージ
                <span className="text-muted-foreground text-xs ml-auto">
                  {formData.message.length}/100字
                </span>
              </Label>
              <Textarea
                placeholder="募集内容や条件を詳しく書いてください..."
                value={formData.message}
                onChange={(e) => {
                  const value = e.target.value;
                  const lines = value.split('\n');
                  
                  // 4行を超える場合は4行目までで切り詰め
                  let processedValue = value;
                  if (lines.length > 4) {
                    processedValue = lines.slice(0, 4).join('\n');
                  }
                  
                  // 100字を超える場合は100字までで切り詰め
                  if (processedValue.length > 100) {
                    processedValue = processedValue.slice(0, 100);
                  }
                  
                  setFormData(prev => ({ ...prev, message: processedValue }));
                }}
                rows={4}
                maxLength={100}
                className={`${isMobile ? 'text-xs' : ''} resize-none overflow-y-auto`}
                style={{ maxHeight: 'calc(1.5rem * 4 + 1rem)' }}
              />
            </div>

          </form>
        </CardContent>
      </Card>

      {/* プレビューモーダル */}
      <Dialog open={showPreviewModal} onOpenChange={setShowPreviewModal}>
        <DialogContent className="max-w-md p-4">
          <DialogHeader>
            <DialogTitle>投稿内容を確認</DialogTitle>
            <DialogDescription>
              この内容で投稿しますか？
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* エラーメッセージ（モーダル内にも表示） */}
            {showErrorToast && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                <div className="text-destructive text-sm">
                  {errorToastMessage.split('\n').map((line) => (
                    <div key={`preview-error-${line}`}>{line}</div>
                  ))}
                </div>
              </div>
            )}
            
            {/* プレビュー内容 */}
            <div className="flex justify-center">
              {(() => {
                const previewParty = generatePreviewParty();
                return (
                  <PartyCard
                    party={{
                      ...previewParty,
                      startAt: typeof previewParty.startAt === 'string' 
                        ? previewParty.startAt 
                        : previewParty.startAt instanceof Date 
                          ? previewParty.startAt.toISOString() 
                          : String(previewParty.startAt),
                      ageGroup: previewParty.ageGroup || undefined,
                      roles: previewParty.roles || undefined,
                      host: {
                        id: user?.id || 'current-user',
                        name: userData?.name || 'あなた',
                        displayID: userData?.displayID || 'あなた'
                      },
                      members: [{
                        id: 'preview-host-member',
                        userId: user?.id || 'current-user',
                        roles: formData.roles,
                        user: {
                          id: user?.id || 'current-user',
                          name: userData?.name || 'あなた',
                          displayID: userData?.displayID || 'あなた',
                          avatarUrl: getImageUrl(userData?.avatarUrl, 'AVATAR')
                        }
                      }],
                      memberCount: 1,
                      partyStatus: 'open' as const,
                      recruitmentStatus: 'available' as const
                    }}
                    currentUserId={user?.id || 'current-user'}
                  />
                );
              })()}
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleCancelPost}
              disabled={isSubmitting}
            >
              キャンセル
            </Button>
            <Button 
              onClick={handleConfirmPost} 
              className="bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-amber-400/80"
              disabled={isSubmitting || submitStatus?.type === 'success'}
            >
              {isSubmitting ? '投稿中...' : '投稿'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});

PostForm.displayName = 'PostForm';

export default PostForm;
