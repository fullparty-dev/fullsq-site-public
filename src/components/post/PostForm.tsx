'use client';

import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Headset, 
  Gamepad2, 
  MessageSquareText,
  Crown,
  ShieldUser,
  Swords,
  Handshake,
  Settings2
} from 'lucide-react';
import Image from 'next/image';
import { ALL_VC_TOOLS, GAME_PLAY_STYLES, ALL_AGE_STANCES, ALL_ROLE_DEFINITIONS, GAME_MAX_MEMBERS, GAME_RANK_INFO, ALL_DEVICES } from '@/lib/constants/masterData';
import { FilterBadge } from '@/components/ui/filter-badge';
import { supabase } from '@/lib/supabase';
import { SuccessMessage } from '@/components/ui/success-message';
import PartyCard from '@/components/game/common/PartyCard';
import PartyCardApex from '@/components/game/apex/PartyCard';
import RankRangeSlider from '@/components/game/common/RankRangeSlider';
import type { Party, User, PartyMember } from '@/types/schema';
import { useAuth } from '@/hooks/useAuth';

interface PostFormProps {
  onSubmit: () => void;
  gameId?: string;
  modeId?: string;
  startTime?: string;
}

export interface PostFormRef {
  triggerPreview: () => void;
}

const PostForm = forwardRef<PostFormRef, PostFormProps>(({ onSubmit, gameId, modeId, startTime }, ref) => {
  const { user, userData } = useAuth();
  // ゲーム・モードごとの最大メンバー数を取得
  const getMaxMembersForGameMode = (gameId?: string, modeId?: string): number => {
    if (!gameId || !modeId) return 6; // デフォルト値

    const gameData = GAME_MAX_MEMBERS.find(game => game.gameId === gameId);
    if (!gameData) return 6;

    const modeData = gameData.modes.find(mode => mode.modeId === modeId);
    return modeData?.maxMembers || 6;
  };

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
  const defaultMaxMembers = Math.min(3, getMaxMembersForGameMode(gameId, modeId));

  // ゲームごとのプレイスタイルを取得
  const getPlayStylesForGame = (gameId?: string) => {
    if (!gameId) return [];
    const gameData = GAME_PLAY_STYLES.find(game => game.gameId === gameId);
    return gameData?.styleTags || [];
  };

  const playStyleOptions = getPlayStylesForGame(gameId);

  // ランク情報があるゲームかチェック
  const hasRankInfo = gameId && GAME_RANK_INFO.some(game => game.gameId === gameId);
  
  // ランクモードかチェック（rank, competitive, compなど）
  const isRankMode = modeId && ['rank', 'competitive', 'comp'].includes(modeId);

  const [formData, setFormData] = useState({
    maxMembers: defaultMaxMembers,
    requireFull: false,
    vcTool: '',
    acceptedDevices: ['PC', 'PS', 'XBOX', 'SWITCH'],
    styleTags: [] as string[],
    ageGroup: '',
    message: '',
    roles: [] as string[],
    rankRange: [0, 7] as [number, number] // デフォルト: ルーキー〜プレデター
  });

  // gameIdやmodeIdが変更された時にmaxMembersを適切な値にリセット
  useEffect(() => {
    const newDefaultMaxMembers = Math.min(3, getMaxMembersForGameMode(gameId, modeId));
    setFormData(prev => ({
      ...prev,
      maxMembers: newDefaultMaxMembers
    }));
  }, [gameId, modeId]);



  // デバイスの追加/削除
  const toggleDevice = (device: string) => {
    setFormData(prev => ({
      ...prev,
      acceptedDevices: prev.acceptedDevices.includes(device)
        ? prev.acceptedDevices.filter(d => d !== device)
        : [...prev.acceptedDevices, device]
    }));
  };

  // ゲーム別の役割定義を取得
  const gameRoles = gameId ? ALL_ROLE_DEFINITIONS.find(def => def.gameId === gameId)?.roles ?? [] : [];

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

  // ゲームに応じたパーティカードコンポーネントを取得
  const getPartyCardComponent = (gameId?: string) => {
    switch (gameId) {
      case 'apex':
        return PartyCardApex;
      // 他のゲーム用のカードコンポーネントを追加
      // case 'valorant':
      //   return PartyCardValorant;
      // case 'ow2':
      //   return PartyCardOW2;
      default:
        return PartyCard;
    }
  };

  // プレビュー用のパーティデータを生成
  const generatePreviewParty = (): Party => {
    
    // 開始時刻を計算
    const getStartTime = () => {
      if (!startTime || startTime === 'now') {
        return new Date().toISOString();
      }
      
      // "HH:MM"形式の時間を現在の日付に適用
      const [hours, minutes] = startTime.split(':').map(Number);
      const startDate = new Date();
      startDate.setHours(hours, minutes, 0, 0);
      
      // 過去の時間の場合は翌日に設定
      if (startDate <= new Date()) {
        startDate.setDate(startDate.getDate() + 1);
      }
      
      return startDate.toISOString();
    };
    
    // ランクIDを取得（実際のカードと同じ形式）
    const getRankIds = (): string[] => {
      if (!hasRankInfo || !isRankMode) return [];
      const gameRanks = GAME_RANK_INFO.find(g => g.gameId === gameId)?.ranks;
      if (!gameRanks) return [];
      return formData.rankRange.map(index => gameRanks[index]?.id || '').filter(Boolean);
    };
    
    // ゲームタイプを適切に設定
    const getGameType = () => {
      if (gameId === 'apex' && modeId === 'rank') return 'RANK';
      return modeId || 'casual';
    };
    
    return {
      id: 'preview-party',
      hostId: user?.id || 'current-user',
      gameTitle: gameId || 'apex',
      type: getGameType(),
      startAt: getStartTime(),
      requireFull: formData.requireFull,
      maxMembers: formData.maxMembers,
      acceptedDevices: formData.acceptedDevices || [],
      rankRange: getRankIds(),
      vcTool: formData.vcTool || '',
      message: formData.message,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isFullConfirmed: false,
      status: 'open',
      endedAt: undefined,
      isRated: false,
      deletedAt: undefined,
      styleTags: formData.styleTags,
      ageGroup: formData.ageGroup || undefined,
      roles: formData.roles.length > 0 ? formData.roles.map(roleId => ({ role: roleId, max: 1 })) : undefined,
      members: [generatePreviewPartyMember()] // プレビュー時は自分を参加者として追加
    };
  };

  // プレビュー用のパーティメンバーデータを生成
  const generatePreviewPartyMember = (): PartyMember => {
    const previewUser: User = {
      id: user?.id || 'current-user',
      displayID: userData?.displayID || 'あなた',
      name: userData?.name || 'あなたの名前',
      avatarUrl: userData?.avatarUrl,
      bannerUrl: userData?.bannerUrl,
      bio: userData?.bio,
      clipUrl: userData?.clipUrl,
      devices: userData?.devices || ['PC'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'email',
      termsAcceptedAt: new Date().toISOString(),
      isFirstLoginComplete: true,
      inviteCode: 'INVITE123',
      usedInviteCode: undefined,
      deletedAt: undefined
    };

    return {
      id: 'preview-member',
      partyId: 'preview-party',
      userId: user?.id || 'current-user',
      joinedAt: new Date().toISOString(),
      leftAt: undefined,
      user: previewUser
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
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

    // Apexのランクモード時はランクレンジも必須
    if (gameId === 'apex' && modeId === 'rank') {
      if (!formData.rankRange || formData.rankRange[0] === undefined || formData.rankRange[1] === undefined) {
        validationErrors.push('募集ランク帯が選択されていません');
      }
    }
    
    if (validationErrors.length > 0) {
      setErrorToastMessage(validationErrors.join('\n'));
      setShowErrorToast(true);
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
    
    try {
      console.log('投稿処理開始...');
      
      // Supabaseから認証トークンを取得
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        console.error('認証エラー:', sessionError);
        setErrorToastMessage('ログインが必要です');
        setShowErrorToast(true);
        setTimeout(() => setShowErrorToast(false), 3000);
        return;
      }

      console.log('認証トークン取得成功');

      // API呼び出し用のデータを準備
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
        rankRange: hasRankInfo && isRankMode ? formData.rankRange.map(index => GAME_RANK_INFO.find(g => g.gameId === gameId)?.ranks[index]?.id || '').filter(Boolean) : undefined
      };

      console.log('送信データ:', postData);

      // パーティ作成APIを呼び出し
      console.log('API呼び出し開始...');
      const response = await fetch('/api/party/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(postData)
      });
      console.log('API呼び出し完了');

      console.log('APIレスポンス:', response.status, response.statusText);

      const result = await response.json();
      console.log('API結果:', result);

      if (!response.ok) {
        throw new Error(result.error || `パーティの作成に失敗しました (${response.status})`);
      }

      // 成功時の処理
      console.log('パーティが作成されました:', result.party);
      setSubmitStatus({ type: 'success', message: 'パーティを作成しました！募集が開始されました。' });
      
      // 1.5秒後にモーダルを閉じてリダイレクト
      setTimeout(() => {
        setShowPreviewModal(false);
        onSubmit();
      }, 1500);

    } catch (error) {
      console.error('パーティ作成エラー:', error);
      const errorMessage = error instanceof Error ? error.message : 'パーティの作成に失敗しました';
      setErrorToastMessage(errorMessage);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 3000);
    } finally {
      console.log('投稿処理完了');
      setIsSubmitting(false);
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

      // Apexのランクモード時はランクレンジも必須
      if (gameId === 'apex' && modeId === 'rank') {
        if (!formData.rankRange || formData.rankRange[0] === undefined || formData.rankRange[1] === undefined) {
          validationErrors.push('募集ランク帯が選択されていません');
        }
      }
      
      if (validationErrors.length > 0) {
        setErrorToastMessage(validationErrors.join('\n'));
        setShowErrorToast(true);
        // 3秒後に自動で非表示
        setTimeout(() => setShowErrorToast(false), 3000);
        return;
      }

      // バリデーション成功時はエラートーストを非表示
      setShowErrorToast(false);
      setShowPreviewModal(true);
    }
  }), [formData, gameId, modeId]);

  return (
    <div className="max-w-2xl mx-auto p-2">
      {/* エラートーストポップアップ */}
      {showErrorToast && (
        <div className="fixed top-4 right-4 z-50 bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg max-w-sm transform transition-all duration-300 ease-in-out translate-x-0">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              {errorToastMessage.split('\n').map((line, index) => (
                <div key={index} className="text-sm">{line}</div>
              ))}
            </div>
            <button 
              onClick={() => setShowErrorToast(false)}
              className="text-white hover:text-gray-200 ml-2"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-500" />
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
                  <span className="text-red-500 ml-1">*</span>
                </Label>
                <div className="flex justify-center">
                  <div className="w-full max-w-md">
                    <div 
                      className="transform-gpu"
                      style={{
                        transform: `scale(${isMobile ? 0.75 : 1})`
                      }}
                    >
                      <RankRangeSlider
                        gameId={gameId || 'apex'}
                        value={formData.rankRange}
                        onChange={(value) => setFormData(prev => ({ ...prev, rankRange: value }))}
                      />
                    </div>
                  </div>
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
                    className="data-[state=checked]:bg-blue-600 [&>span]:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* VCツール */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <Headset className="h-4 w-4" />
                VCツール
                <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={formData.vcTool} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, vcTool: value }))}
              >
                                 <SelectTrigger>
                   <SelectValue placeholder="ツールを選択" />
                 </SelectTrigger>
                <SelectContent>
                  {ALL_VC_TOOLS.map(tool => (
                    <SelectItem key={tool.id} value={tool.id}>
                      {tool.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

                         {/* 募集デバイス */}
             <div className="space-y-2">
               <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                 <Gamepad2 className="h-4 w-4" />
                 募集デバイス
               </Label>
              <div className="flex flex-wrap gap-2 justify-center">
                {ALL_DEVICES.map(device => {
                  const isSelected = formData.acceptedDevices.includes(device.id);
                  return (
                    <FilterBadge
                      key={device.id}
                      selected={isSelected}
                      onClick={() => toggleDevice(device.id)}
                      icon={
                        <Image 
                          src={device.iconUrl} 
                          alt={device.name} 
                          width={16} 
                          height={16} 
                          className={isMobile ? "h-3 w-3" : "h-4 w-4"} 
                        />
                      }
                      className={isMobile ? 'px-2 py-1.5' : 'px-3 py-2'}
                    >
                      <span className={isMobile ? "text-xs" : "text-sm"}>{device.name}</span>
                    </FilterBadge>
                  );
                })}
              </div>
            </div>

            {/* プレイスタイル・年齢スタンス */}
            <div className="grid grid-cols-2 gap-4">
              {/* プレイスタイル */}
              <div className="space-y-2">
                <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                  <Swords className="h-4 w-4" />
                  プレイスタイル
                  <span className="text-red-500 ml-1">*</span>
                </Label>
                <Select 
                  value={formData.styleTags[0] || ''} 
                  onValueChange={(value) => setFormData(prev => ({ 
                    ...prev, 
                    styleTags: value ? [value] : [] 
                  }))}
                >
                  <SelectTrigger className={isMobile ? "text-xs" : "text-sm"}>
                    <SelectValue placeholder={isMobile ? "スタイル選択" : "プレイスタイルを選択"} />
                  </SelectTrigger>
                  <SelectContent>
                    {playStyleOptions.map(style => (
                      <SelectItem key={style.id} value={style.id}>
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
                  <span className="text-red-500 ml-1">*</span>
                </Label>
                <Select 
                  value={formData.ageGroup} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, ageGroup: value }))}
                >
                  <SelectTrigger className={isMobile ? "text-xs" : "text-sm"}>
                    <SelectValue placeholder={isMobile ? "年齢選択" : "年齢スタンスを選択"} />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_AGE_STANCES.map(stance => (
                      <SelectItem key={stance.id} value={stance.id}>
                        {stance.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* メッセージ */}
            <div className="space-y-2">
              <Label className={`${isMobile ? 'text-xs' : 'text-sm'} flex items-center gap-2`}>
                <MessageSquareText className="h-4 w-4" />
                募集メッセージ
              </Label>
              <Textarea
                placeholder="募集内容や条件を詳しく書いてください..."
                value={formData.message}
                onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                rows={4}
                className={isMobile ? 'text-xs' : ''}
              />
            </div>

            {/* 役割 - Apex以外のゲームでのみ表示 */}
            {gameRoles.length > 0 && gameId !== 'apex' && (
              <div className="space-y-2">
                <Label className={isMobile ? 'text-xs' : 'text-sm'}>募集役割</Label>
                <div className="flex flex-wrap gap-2">
                  {gameRoles.map(role => (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => toggleRole(role.id)}
                      className={`
                        px-3 py-1 rounded-full text-sm transition-colors
                        ${formData.roles.includes(role.id)
                          ? 'bg-blue-100 text-blue-700 border border-blue-200'
                          : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                        }
                      `}
                    >
                      {role.name}
                    </button>
                  ))}
                </div>
              </div>
            )}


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
            {/* ステータスメッセージ（成功時のみモーダル内に表示） */}
            {submitStatus?.type === 'success' && (
              <SuccessMessage message={submitStatus.message} />
            )}
            
            {/* エラーメッセージ（モーダル内にも表示） */}
            {showErrorToast && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="text-red-800 text-sm">
                  {errorToastMessage.split('\n').map((line, index) => (
                    <div key={index}>{line}</div>
                  ))}
                </div>
              </div>
            )}
            
            {/* プレビュー内容 */}
            {(() => {
              const PartyCardComponent = getPartyCardComponent(gameId);
              return (
                <div className="flex justify-center">
                  <PartyCardComponent
                    party={generatePreviewParty()}
                    users={[]} // membersフィールドを使用するため空配列
                    currentUserId={user?.id}
                    showJoinButton={true}
                  />
                </div>
              );
            })()}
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
              className="bg-blue-600 hover:bg-blue-700"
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
