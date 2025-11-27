'use client';

import { 
  Timer,
  X,
  Gamepad2,
  Headset,
  Settings2
} from 'lucide-react';
import { useState, useEffect } from 'react';
import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useGameMasterData } from '@/hooks/useGameMasterData';
import { SoloSqIcon } from '@/components/ui/solosq-icon';

interface SoloSqWaitingCardProps {
  matchData: {
    gameId: string;
    modeId: string;
    maxMembers: number;
    rankRange: [number, number];
    acceptedDevices: string[];
    vcTool: string;
    roles: string[];
    startTime: string;
    createdAt: string;
  };
  onCancel: () => void;
}

export default function SoloSqWaitingCard({ matchData, onCancel }: SoloSqWaitingCardProps) {
  const { data: gameMasterData } = useGameMasterData();
  const [elapsedTime, setElapsedTime] = useState(0);

  // 経過時間を計算
  useEffect(() => {
    const startTime = new Date(matchData.createdAt).getTime();
    
    const updateElapsedTime = () => {
      const now = Date.now();
      const elapsed = Math.floor((now - startTime) / 1000); // 秒
      setElapsedTime(elapsed);
    };

    updateElapsedTime();
    const interval = setInterval(updateElapsedTime, 1000);

    return () => clearInterval(interval);
  }, [matchData.createdAt]);

  // 経過時間をフォーマット（分:秒）
  const formatElapsedTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // ゲーム情報を取得
  const game = gameMasterData?.games.find(g => g.id === matchData.gameId);
  const mode = gameMasterData?.modes.find(m => m.gameId === matchData.gameId && m.modeId === matchData.modeId);
  

  // ランク範囲を表示用に変換（ランクモードの場合のみ）
  const getRankRangeDisplay = () => {
    // カジュアルモードの場合は表示しない
    if (matchData.modeId !== 'rank') return null;
    
    if (!matchData.rankRange) return null;
    
    const gameRanks = gameMasterData?.ranks
      ?.filter(rank => rank.gameId === matchData.gameId)
      .sort((a, b) => a.order - b.order) || [];
    
    if (gameRanks.length === 0) return null;
    
    const minRank = gameRanks[matchData.rankRange[0]];
    const maxRank = gameRanks[matchData.rankRange[1]];
    
    if (!minRank || !maxRank) return null;
    
    if (minRank.rankId === maxRank.rankId) {
      return minRank.name;
    }
    
    return `${minRank.name} 〜 ${maxRank.name}`;
  };

  // デバイス情報を取得
  const getDeviceInfo = (deviceId: string) => {
    if (!gameMasterData) return null;
    return gameMasterData.devices.find(d => d.id === deviceId);
  };

  // VCツール情報を取得
  const getVcToolInfo = (vcToolId: string) => {
    if (!gameMasterData) return null;
    return gameMasterData.vcTools.find(vc => vc.id === vcToolId);
  };


  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <SoloSqIcon scale={0.8} />
              SoloSq - マッチング待機中
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 経過時間 */}
          <div className="flex items-center justify-center gap-2 text-lg font-semibold">
            <Timer className="h-5 w-5 text-primary" />
            <span>{formatElapsedTime(elapsedTime)}</span>
          </div>

          {/* マッチング条件 */}
          <div className="space-y-4">
            <div className="text-center text-sm text-muted-foreground mb-4">
              マッチング条件に合うソロ勢を探しています...
            </div>

            {/* ゲーム・モード */}
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <Gamepad2 className="h-4 w-4 text-foreground" />
              <span className="font-medium">{game?.name || matchData.gameId}</span>
              {mode && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-sm">{mode.name}</span>
                </>
              )}
            </div>

            {/* ランク範囲 */}
            {getRankRangeDisplay() && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <Settings2 className="h-4 w-4 text-foreground" />
                <span className="text-sm">{getRankRangeDisplay()}</span>
              </div>
            )}

            {/* デバイス */}
            {matchData.acceptedDevices && matchData.acceptedDevices.length > 0 && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <Gamepad2 className="h-4 w-4 text-foreground" />
                <div className="flex items-center gap-2 flex-wrap">
                  {matchData.acceptedDevices.map(deviceId => {
                    const device = getDeviceInfo(deviceId);
                    return device ? (
                      <div key={deviceId} className="flex items-center gap-1">
                        <Image 
                          src={device.iconUrl} 
                          alt={device.name} 
                          width={16} 
                          height={16} 
                          className="h-4 w-4" 
                        />
                        <span className="text-sm">{device.name}</span>
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            )}

            {/* VCツール */}
            {matchData.vcTool && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <Headset className="h-4 w-4 text-foreground" />
                {(() => {
                  const vcTool = getVcToolInfo(matchData.vcTool);
                  return (
                    <span className="text-sm">{vcTool?.name || matchData.vcTool}</span>
                  );
                })()}
              </div>
            )}
          </div>

          {/* キャンセルボタン */}
          <div className="flex justify-center pt-4">
            <Button
              variant="outline"
              onClick={onCancel}
              className="w-full sm:w-auto"
            >
              マッチングをキャンセル
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


