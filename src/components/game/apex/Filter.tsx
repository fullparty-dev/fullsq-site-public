'use client';

import React, { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ALL_DEVICES, ALL_VC_TOOLS, GAME_PLAY_STYLES, ALL_AGE_STANCES } from '@/lib/constants/masterData';
import RankRangeSlider from './RankRangeSlider';
import Image from 'next/image';


export interface ApexFilterState {
  rankRange: [number, number]; // [minIndex, maxIndex]
  devices: string[];
  vcTool: string[];
  playStyle: string[];
  ageStance: string[];
  requireFull: boolean[];
}

interface ApexFilterProps {
  filters: ApexFilterState;
  onFiltersChange: (filters: ApexFilterState) => void;
  onReset: () => void;
  currentMode?: string; // 'casual' | 'rank' | 'other'
}

export default function ApexFilter({
  filters,
  onFiltersChange,
  currentMode = 'casual'
}: ApexFilterProps) {
  const [localFilters, setLocalFilters] = useState<ApexFilterState>(filters);
  
  // 外部フィルターが変更された時にローカルフィルターを同期
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const updateFilter = (key: keyof ApexFilterState, value: ApexFilterState[keyof ApexFilterState]) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  // 選択状態を即座に反映するためのヘルパー関数
  const isSelected = (key: keyof ApexFilterState, value: string | boolean) => {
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



  return (
    <div className="space-y-6 text-gray-900">
      {/* ランク範囲 - ランクモードの時のみ表示 */}
      {currentMode === 'rank' && (
        <>
          <div className="flex items-center gap-3">
            <Label className="text-xs font-medium text-gray-900 min-w-[70px] text-left">ランク範囲</Label>
            <div className="flex-1">
              <RankRangeSlider
                value={localFilters.rankRange}
                onChange={handleRankRangeChange}
              />
            </div>
          </div>
          <Separator />
        </>
      )}

      {/* 成立条件 */}
      <div className="flex items-center gap-3">
        <Label className="text-xs font-medium text-gray-900 min-w-[70px] text-left">成立条件</Label>
        <div className="flex flex-wrap gap-2">
                      <Badge
              variant="outline"
              className={`cursor-pointer ${
                isSelected('requireFull', true)
                  ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                  : "bg-gray-50 text-gray-400 border-gray-100"
              }`}
              onClick={() => {
                const newRequireFull = isSelected('requireFull', true)
                  ? localFilters.requireFull.filter(r => r !== true)
                  : [...localFilters.requireFull, true];
                updateFilter('requireFull', newRequireFull);
              }}
            >
            フルパで成立
          </Badge>
                      <Badge
              variant="outline"
              className={`cursor-pointer ${
                isSelected('requireFull', false)
                  ? "bg-orange-100 text-orange-800 border-orange-200"
                  : "bg-gray-50 text-gray-400 border-gray-100"
              }`}
              onClick={() => {
                const newRequireFull = isSelected('requireFull', false)
                  ? localFilters.requireFull.filter(r => r !== false)
                  : [...localFilters.requireFull, false];
                updateFilter('requireFull', newRequireFull);
              }}
            >
            集まり次第
          </Badge>
        </div>
      </div>

      <Separator />

      {/* デバイス */}
      <div className="flex items-center gap-3">
        <Label className="text-xs font-medium text-gray-900 min-w-[70px] text-left">デバイス</Label>
        <div className="flex flex-wrap gap-2">
          {ALL_DEVICES.map((device) => {
            const selected = localFilters.devices.includes(device.id);
            return (
              <Badge
                key={device.id}
                variant="outline"
                className={`cursor-pointer flex items-center gap-1 ${
                  selected 
                    ? "bg-purple-100 text-purple-800 border-purple-200" 
                    : "bg-gray-50 text-gray-400 border-gray-100"
                }`}
                onClick={() => toggleDevice(device.id)}
              >
                <Image
                  src={device.iconUrl}
                  alt={device.name}
                  width={12}
                  height={12}
                  className={`w-3 h-3 ${selected ? '' : 'opacity-50'}`}
                />
                {device.name}
              </Badge>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* VCツール */}
      <div className="flex items-center gap-3">
        <Label className="text-xs font-medium text-gray-900 min-w-[70px] text-left">VCツール</Label>
        <div className="flex flex-wrap gap-2">
          {ALL_VC_TOOLS.map((tool) => {
            const selected = isSelected('vcTool', tool.id);
            return (
              <Badge
                key={tool.id}
                variant="outline"
                className={`cursor-pointer ${
                  selected 
                    ? "bg-purple-100 text-purple-800 border-purple-200" 
                    : "bg-gray-50 text-gray-400 border-gray-100"
                }`}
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
      <div className="flex items-center gap-3">
        <Label className="text-xs font-medium text-gray-900 min-w-[70px] text-left">プレイスタイル</Label>
        <div className="flex flex-wrap gap-2">
          {(GAME_PLAY_STYLES.find(game => game.gameId === "apex")?.playStyles || []).map((style) => {
            const selected = isSelected('playStyle', style.id);
            return (
                            <Badge
                key={style.id}
                variant="outline"
                className={`cursor-pointer ${
                  selected
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-gray-50 text-gray-400 border-gray-100"
                }`}
                onClick={() => {
                  const newPlayStyles = selected
                    ? localFilters.playStyle.filter(s => s !== style.id)
                    : [...localFilters.playStyle, style.id];
                  updateFilter('playStyle', newPlayStyles);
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
      <div className="flex items-center gap-3">
        <Label className="text-xs font-medium text-gray-900 min-w-[70px] text-left">年齢スタンス</Label>
        <div className="flex flex-wrap gap-2">
          {ALL_AGE_STANCES.map((stance) => {
            const selected = isSelected('ageStance', stance.id);
            return (
                            <Badge
                key={stance.id}
                variant="outline"
                className={`cursor-pointer ${
                  selected
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-gray-50 text-gray-400 border-gray-100"
                }`}
                onClick={() => {
                  const newAgeStances = selected
                    ? localFilters.ageStance.filter(a => a !== stance.id)
                    : [...localFilters.ageStance, stance.id];
                  updateFilter('ageStance', newAgeStances);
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
