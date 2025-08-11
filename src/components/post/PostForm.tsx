'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Users, 
  Mic, 
  Gamepad2, 
  MessageSquare,
  Crown
} from 'lucide-react';
import Image from 'next/image';
import { ALL_VC_TOOLS, ALL_PLAY_STYLES, ALL_AGE_STANCES } from '@/lib/constants/masterData';

interface PostFormProps {
  onSubmit: () => void;
  gameId?: string;
  modeId?: string;
}

export default function PostForm({ onSubmit, gameId, modeId }: PostFormProps) {
  const [formData, setFormData] = useState({
    maxMembers: 3,
    requireFull: false,
    vcTool: 'DISCORD',
    acceptedDevices: ['PC'],
    playStyle: '',
    ageStance: '',
    message: '',
    roles: [] as string[]
  });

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

  // 役割の追加/削除
  const toggleRole = (role: string) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role]
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: 実際のAPI呼び出しでformDataを使用
    console.log('Form data:', { ...formData, gameId, modeId });
    onSubmit();
  };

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
                  <SelectItem value="2">2人</SelectItem>
                  <SelectItem value="3">3人</SelectItem>
                  <SelectItem value="4">4人</SelectItem>
                  <SelectItem value="5">5人</SelectItem>
                  <SelectItem value="6">6人</SelectItem>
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
                  {ALL_PLAY_STYLES.map(style => (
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
            <div className="space-y-2">
              <Label>募集役割</Label>
              <div className="flex flex-wrap gap-2">
                {['IGL', 'Fragger', 'Support', 'Flex'].map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`
                      px-3 py-1 rounded-full text-sm transition-colors
                      ${formData.roles.includes(role)
                        ? 'bg-blue-100 text-blue-700 border border-blue-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                      }
                    `}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* プレビュー */}
            <Card className="bg-gray-50">
              <CardHeader>
                <CardTitle className="text-sm">プレビュー</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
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
              </CardContent>
            </Card>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
