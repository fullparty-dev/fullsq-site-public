'use client';

import { 
  Settings2, 
  ShieldUser, 
  Gamepad2, 
  Headset, 
  Swords, 
  Handshake 
} from 'lucide-react';
import Image from 'next/image';
import React, { useState, useEffect } from 'react';

import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { useMasterData } from '@/hooks/useMasterData';
import { analytics } from '@/lib/analytics';

import RankRangeSlider from './RankRangeSlider';

export interface FilterState {
  rankRange: [number, number]; // [minIndex, maxIndex]
  devices: string[];
  vcTool: string[];
  styleTags: string[];
  ageGroup: string[];
  requireFull: boolean[];
}

interface FilterProps {
  gameId: string;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  onReset: () => void;
  currentMode?: string;
}

export default function Filter({
  gameId,
  filters,
  onFiltersChange,
  currentMode
}: FilterProps) {
  const { data: masterData, loading: masterDataLoading } = useMasterData();
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);
  
  // 外部フィルターが変更された時にローカルフィルターを同期
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const updateFilter = (key: keyof FilterState, value: FilterState[keyof FilterState]) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
    // フィルタ変更イベントを自動追跡（Switch、RankRangeSliderは各コンポーネントで自動追跡済み）
    // Badgeのクリックはここで追跡（選択値の配列全体が必要なため）
    if (key !== 'rankRange' && key !== 'requireFull') {
      analytics.trackFilterChange(key, value);
    }
  };

  // 選択状態を即座に反映するためのヘルパー関数
  const isSelected = (key: keyof FilterState, value: string | boolean): boolean => {
    const filterValue = localFilters[key];
    if (Array.isArray(filterValue)) {
      // 型ガード: 配列の要素型とvalueの型が一致する場合のみチェック
      if (typeof value === 'string') {
        return (filterValue as string[]).includes(value);
      } else if (typeof value === 'boolean') {
        return (filterValue as boolean[]).includes(value);
      }
    }
    return false;
  };

  const handleRankRangeChange = (value: [number, number]) => {
    updateFilter('rankRange', value);
  };

  const toggleDevice = (device: string) => {
    const newDevices = localFilters.devices.includes(device)
      ? localFilters.devices.filter(d => d !== device)
      : [...localFilters.devices, device];
    updateFilter('devices', newDevices);
  };

  // ゲームに応じたランク表示条件を取得
  const shouldShowRankRange = () => {
    return currentMode === 'rank';
  };

  // マスターデータが読み込み中の場合はローディング表示
  if (masterDataLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(var(--system-gray-800))] mx-auto mb-4"></div>
          <p className="text-[hsl(var(--system-gray-600))]">フィルタを読み込み中...</p>
        </div>
      </div>
    );
  }

  // マスターデータが取得できない場合はエラー表示
  if (!masterData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-[hsl(var(--state-error))]">フィルタの読み込みに失敗しました</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-foreground">
      {/* ランク範囲 - 条件付き表示 */}
      {shouldShowRankRange() && (
        <>
          <div className="space-y-2">
            <Label className="text-xs font-medium text-foreground flex items-center gap-1">
              <Settings2 className="h-3 w-3" />
              募集ランク帯
            </Label>
            <div className="w-full">
              <RankRangeSlider
                gameId={gameId}
                value={localFilters.rankRange}
                onChange={handleRankRangeChange}
                sliderLabel="rankRange"
              />
            </div>
          </div>
          <Separator />
        </>
      )}

      {/* フルパーティで成立のみ */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-foreground flex items-center gap-1">
          <ShieldUser className="h-3 w-3" />
          フルパーティで成立のみ
        </Label>
        <div className="flex justify-center">
          <Switch
            switchLabel="requireFull"
            checked={localFilters.requireFull.includes(true)}
            onCheckedChange={(checked) => {
              if (checked) {
                // オンの時: フルパーティで成立のみ
                updateFilter('requireFull', [true]);
              } else {
                // オフの時: 両方表示（フィルターなし）
                updateFilter('requireFull', []);
              }
            }}
          />
        </div>
      </div>

      <Separator />

      {/* デバイス */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-foreground flex items-center gap-1">
          <Gamepad2 className="h-3 w-3" />
          募集デバイス
        </Label>
        <div className="flex flex-wrap gap-2">
          {masterData.devices.map((device) => {
            const selected = localFilters.devices.includes(device.id);
            return (
              <Badge
                key={device.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer"
                onClick={() => toggleDevice(device.id)}
              >
                <Image
                  src={device.iconUrl}
                  alt={device.name}
                  width={12}
                  height={12}
                  className={`w-3 h-3 mr-1 ${selected ? '' : 'opacity-50'}`}
                />
                {device.name}
              </Badge>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* VCツール */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-foreground flex items-center gap-1">
          <Headset className="h-3 w-3" />
          VCツール
        </Label>
        <div className="flex flex-wrap gap-2">
          {masterData.vcTools.map((tool) => {
            const selected = isSelected('vcTool', tool.id);
            return (
              <Badge
                key={tool.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer"
                onClick={() => {
                  const newVcTools = selected
                    ? localFilters.vcTool.filter(t => t !== tool.id)
                    : [...localFilters.vcTool, tool.id];
                  updateFilter('vcTool', newVcTools);
                }}
              >
                {tool.name}
              </Badge>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* プレイスタイル */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-foreground flex items-center gap-1">
          <Swords className="h-3 w-3" />
          プレイスタイル
        </Label>
        <div className="flex flex-wrap gap-2">
          {(masterData.styleTags?.filter(style => style.gameId === gameId) || []).map((style) => {
            const selected = isSelected('styleTags', style.tagId);
            return (
              <Badge
                key={style.tagId}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer"
                onClick={() => {
                  const newStyleTags = selected
                    ? localFilters.styleTags.filter(s => s !== style.tagId)
                    : [...localFilters.styleTags, style.tagId];
                  updateFilter('styleTags', newStyleTags);
                }}
              >
                {style.name}
              </Badge>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* 年齢スタンス */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-foreground flex items-center gap-1">
          <Handshake className="h-3 w-3" />
          年齢スタンス
        </Label>
        <div className="flex flex-wrap gap-2">
          {masterData.ageGroups.map((stance) => {
            const selected = isSelected('ageGroup', stance.id);
            return (
              <Badge
                key={stance.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer"
                onClick={() => {
                  const newAgeGroups = selected
                    ? localFilters.ageGroup.filter(a => a !== stance.id)
                    : [...localFilters.ageGroup, stance.id];
                  updateFilter('ageGroup', newAgeGroups);
                }}
              >
                {stance.name}
              </Badge>
            );
          })}
        </div>
      </div>
    </div>
  );
}
