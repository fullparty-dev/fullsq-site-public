'use client';

import React, { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ALL_DEVICES, ALL_VC_TOOLS, GAME_PLAY_STYLES, ALL_AGE_STANCES } from '@/lib/constants/masterData';
import RankRangeSlider from './RankRangeSlider';
import Image from 'next/image';
import { 
  Settings2, 
  ShieldUser, 
  Gamepad2, 
  Headset, 
  Swords, 
  Handshake 
} from 'lucide-react';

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
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);
  
  // 外部フィルターが変更された時にローカルフィルターを同期
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const updateFilter = (key: keyof FilterState, value: FilterState[keyof FilterState]) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  // 選択状態を即座に反映するためのヘルパー関数
  const isSelected = (key: keyof FilterState, value: string | boolean) => {
    const filterValue = localFilters[key];
    if (Array.isArray(filterValue)) {
      return filterValue.includes(value as never);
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
          {ALL_DEVICES.map((device) => {
            const selected = localFilters.devices.includes(device.id);
            return (
              <Badge
                key={device.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer badge-filter-hover"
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
          {ALL_VC_TOOLS.map((tool) => {
            const selected = isSelected('vcTool', tool.id);
            return (
              <Badge
                key={tool.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer badge-filter-hover"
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
          {(GAME_PLAY_STYLES.find(game => game.gameId === gameId)?.styleTags || []).map((style) => {
            const selected = isSelected('styleTags', style.id);
            return (
              <Badge
                key={style.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer badge-filter-hover"
                onClick={() => {
                  const newStyleTags = selected
                    ? localFilters.styleTags.filter(s => s !== style.id)
                    : [...localFilters.styleTags, style.id];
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
          {ALL_AGE_STANCES.map((stance) => {
            const selected = isSelected('ageGroup', stance.id);
            return (
              <Badge
                key={stance.id}
                variant={selected ? "filterSelected" : "filter"}
                className="cursor-pointer badge-filter-hover"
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
