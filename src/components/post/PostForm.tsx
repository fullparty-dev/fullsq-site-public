'use client';

import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Mic, 
  Gamepad2, 
  MessageSquare,
  Crown
} from 'lucide-react';
import Image from 'next/image';
import { ALL_VC_TOOLS, GAME_PLAY_STYLES, ALL_AGE_STANCES, ALL_ROLE_DEFINITIONS, GAME_MAX_MEMBERS } from '@/lib/constants/masterData';

interface PostFormProps {
  onSubmit: () => void;
  gameId?: string;
  modeId?: string;
}

export interface PostFormRef {
  triggerPreview: () => void;
}

const PostForm = forwardRef<PostFormRef, PostFormProps>(({ onSubmit, gameId, modeId }, ref) => {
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
    return gameData?.playStyles || [];
  };

  const playStyleOptions = getPlayStylesForGame(gameId);

  const [formData, setFormData] = useState({
    maxMembers: defaultMaxMembers,
    requireFull: false,
    vcTool: 'DISCORD',
    acceptedDevices: ['PC'],
    playStyle: '',
    ageStance: '',
    message: '',
    roles: [] as string[]
  });

  // gameIdやmodeIdが変更された時にmaxMembersを適切な値にリセット
  useEffect(() => {
    const newDefaultMaxMembers = Math.min(3, getMaxMembersForGameMode(gameId, modeId));
    setFormData(prev => ({
      ...prev,
      maxMembers: newDefaultMaxMembers
    }));
  }, [gameId, modeId]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // プレビューモーダルを表示
    setShowPreviewModal(true);
  };

  const handleConfirmPost = () => {
    // TODO: 実際のAPI呼び出しでformDataを使用
    console.log('Form data:', { ...formData, gameId, modeId });
    setShowPreviewModal(false);
    onSubmit();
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

  // ヘッダーからの投稿ボタンクリック用
  useImperativeHandle(ref, () => ({
    triggerPreview: () => {
      setShowPreviewModal(true);
    }
  }), []);

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-500" />
            パーティ設定
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 最大メンバー数 */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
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
            <div className="flex items-center justify-between">
              <Label>フルパーティで成立</Label>
              <Switch
                checked={formData.requireFull}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, requireFull: checked }))}
              />
            </div>

            {/* VCツール */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Mic className="h-4 w-4" />
                VCツール
              </Label>
              <Select 
                value={formData.vcTool} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, vcTool: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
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

            {/* 対応デバイス */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4" />
                対応デバイス
              </Label>
              <div className="flex flex-wrap gap-2">
                {['PC', 'PS', 'XBOX', 'SWITCH'].map(device => {
                  const iconPath = getDeviceIcon(device);
                  const isSelected = formData.acceptedDevices.includes(device);
                  return (
                    <button
                      key={device}
                      type="button"
                      onClick={() => toggleDevice(device)}
                      className={`
                        flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors
                        ${isSelected 
                          ? 'bg-blue-50 border-blue-200 text-blue-700' 
                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                        }
                      `}
                    >
                      {iconPath && (
                        <Image src={iconPath} alt={device} width={16} height={16} className="h-4 w-4" />
                      )}
                      <span className="text-sm">{device}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* プレイスタイル */}
            <div className="space-y-2">
              <Label>プレイスタイル</Label>
              <Select 
                value={formData.playStyle} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, playStyle: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="プレイスタイルを選択" />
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
              <Label>年齢スタンス</Label>
              <Select 
                value={formData.ageStance} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, ageStance: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="年齢スタンスを選択" />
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

            {/* メッセージ */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                募集メッセージ
              </Label>
              <Textarea
                placeholder="募集内容や条件を詳しく書いてください..."
                value={formData.message}
                onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                rows={4}
              />
            </div>

            {/* 役割 */}
            {gameRoles.length > 0 && (
              <div className="space-y-2">
                <Label>募集役割</Label>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>投稿内容を確認</DialogTitle>
            <DialogDescription>
              この内容で投稿しますか？
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* プレビュー内容 */}
            <Card className="bg-gray-50">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant={formData.requireFull ? "default" : "secondary"}>
                    {formData.requireFull ? 'フルパで成立' : '集まり次第'}
                  </Badge>
                  <span className="text-sm text-gray-600">
                    {formData.maxMembers}人募集
                  </span>
                </div>
                
                {formData.message && (
                  <div className="bg-white p-3 rounded-lg">
                    <p className="text-sm text-gray-700">{formData.message}</p>
                  </div>
                )}

                {formData.vcTool && (
                  <div className="text-sm text-gray-600">
                    <strong>VCツール:</strong> {ALL_VC_TOOLS.find(tool => tool.id === formData.vcTool)?.name}
                  </div>
                )}

                {formData.acceptedDevices.length > 0 && (
                  <div className="text-sm text-gray-600">
                    <strong>対応デバイス:</strong> {formData.acceptedDevices.join(', ')}
                  </div>
                )}

                {formData.playStyle && (
                  <div className="text-sm text-gray-600">
                    <strong>プレイスタイル:</strong> {playStyleOptions.find(style => style.id === formData.playStyle)?.name}
                  </div>
                )}

                {formData.ageStance && (
                  <div className="text-sm text-gray-600">
                    <strong>年齢スタンス:</strong> {ALL_AGE_STANCES.find(stance => stance.id === formData.ageStance)?.name}
                  </div>
                )}

                {formData.roles.length > 0 && (
                  <div className="text-sm text-gray-600">
                    <strong>募集役割:</strong> {formData.roles.map(roleId => 
                      gameRoles.find(r => r.id === roleId)?.name || roleId
                    ).join(', ')}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={handleCancelPost}>
              キャンセル
            </Button>
            <Button onClick={handleConfirmPost} className="bg-blue-600 hover:bg-blue-700">
              投稿
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});

PostForm.displayName = 'PostForm';

export default PostForm;
