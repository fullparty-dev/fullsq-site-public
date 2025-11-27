'use client';

import { Users, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import PartyStatusManager from '@/components/party/PartyStatusManager';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { useParties as useParticipatingParties } from '@/hooks/useParticipatingParties';
import SoloSqWaitingCard from '@/components/solosq/SoloSqWaitingCard';
import { useGameMasterData } from '@/hooks/useGameMasterData';
import { authFetch } from '@/lib/auth';

export default function ParticipatingTab() {
  const { user, isLoggingOut, isAuthenticated } = useAuth();
  const { data: gameMasterData } = useGameMasterData();

  // 🎯 リアルタイム専用のパーティ管理（成功後反映）
  const {
    parties,
    loading,
    error,
    refetch: refetchParties
  } = useParticipatingParties();

  // SoloSqマッチング待機状態
  const [isWaiting, setIsWaiting] = useState(false);
  const [waitingData, setWaitingData] = useState<{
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
    createdAt: string;
  } | null>(null);

  // 初回データ取得（ParticipatingTabでのみ実行）
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      refetchParties();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🚀 リアルタイム更新: SSEを使用
  useRealtime(
    {
      'party-update': () => {
        // パーティ更新イベントを受信したらパーティリストを更新
        void refetchParties();
      },
      match: (data: unknown) => {
        // マッチング成功通知を受信
        const eventData = data as {
          type?: string;
          partyId?: string;
          message?: string;
        };
        
        if (eventData.type === 'solosq_match_success' && eventData.partyId) {
          // 待機状態を解除
          setIsWaiting(false);
          setWaitingData(null);
          // パーティリストを更新
          void refetchParties();
        }
      }
    },
    isAuthenticated
  );

  // マッチングキャンセル処理
  const handleCancelMatching = async () => {
    try {
      const response = await authFetch('/api/solosq/cancel', {
        method: 'POST'
      });

      const data = await response.json();
      
      if (data.success) {
        setIsWaiting(false);
        setWaitingData(null);
      }
    } catch (_error) {
      // エラーは無視
    }
  };

  // ページ読み込み時に待機状態をチェック
  useEffect(() => {
    const checkWaitingStatus = async () => {
      try {
        const response = await authFetch('/api/solosq/status');
        const data = await response.json();
        
        if (data.success && data.isWaiting && data.queueEntry) {
          setIsWaiting(true);
          
          // rankRangeを[number, number]に変換
          let rankRange: [number, number] = [0, 7]; // デフォルト値
          if (data.queueEntry.rankRange && data.queueEntry.rankRange.length > 0 && gameMasterData) {
            const gameRanks = gameMasterData.ranks
              ?.filter(rank => rank.gameId === data.queueEntry.gameId)
              .sort((a, b) => a.order - b.order) || [];
            
            if (gameRanks.length > 0) {
              const rankIds = data.queueEntry.rankRange;
              const indices = rankIds
                .map((rankId: string) => gameRanks.findIndex(r => r.rankId === rankId))
                .filter((idx: number) => idx !== -1);
              
              if (indices.length > 0) {
                const minIndex = Math.min(...indices);
                const maxIndex = Math.max(...indices);
                rankRange = [minIndex, maxIndex];
              }
            }
          }
          
          setWaitingData({
            gameId: data.queueEntry.gameId,
            modeId: data.queueEntry.modeId,
            maxMembers: data.queueEntry.maxMembers,
            rankRange,
            acceptedDevices: data.queueEntry.acceptedDevices || [],
            vcTool: data.queueEntry.vcTool,
            styleTags: data.queueEntry.styleTags || ['any'],
            ageGroup: data.queueEntry.ageGroup || 'any',
            roles: data.queueEntry.roles || [],
            startTime: 'now',
            createdAt: data.queueEntry.createdAt
          });
        } else {
          setIsWaiting(false);
          setWaitingData(null);
        }
      } catch (_error) {
        // エラーは無視（初回アクセス時など）
        setIsWaiting(false);
        setWaitingData(null);
      }
    };

    if (isAuthenticated) {
      void checkWaitingStatus();
    }
  }, [isAuthenticated, gameMasterData]);





  // 未ログインの場合は専用の表示
  if (!user) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">参加中のパーティ</h2>
        <p className="mb-8 max-w-md mx-auto">
          ログインして参加中のパーティを確認しましょう
        </p>
        <p className="text-sm">
          パーティに参加するにはログインが必要です
        </p>
      </div>
    );
  }

  // ログアウト処理中の場合は専用の表示
  if (isLoggingOut) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner text="ログアウト中..." size="sm" inline />
      </div>
    );
  }

  if (loading) {
    return <LoadingSpinner text="読み込み中..." />;
  }

  if (error) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <AlertCircle className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">エラーが発生しました</h2>
        <p className="mb-8 max-w-md mx-auto">
          参加中パーティの読み込みに失敗しました
        </p>
        <p className="text-sm">
          しばらく時間をおいてから再度お試しください
        </p>
      </div>
    );
  }

  // マッチング待機中の場合は待機画面を表示
  if (isWaiting && waitingData) {
    return (
      <div className="flex justify-center pb-1">
        <div className="w-full max-w-2xl px-2">
          <SoloSqWaitingCard 
            matchData={waitingData}
            onCancel={handleCancelMatching}
          />
        </div>
      </div>
    );
  }

  if (parties.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">参加中のパーティ</h2>
        <p className="mb-8 max-w-md mx-auto">
          現在参加中のパーティはありません
        </p>
        <p className="text-sm">
          パーティを探して参加してみましょう
        </p>
      </div>
    );
  }

  return (
    <div className="flex justify-center pb-1">
      <div className="w-full max-w-2xl px-2">

        {/* パーティ状態管理コンポーネントを最初に表示 */}
        {parties.map((party) => (
          <PartyStatusManager
            key={`status-${party.id}`}
            partyId={party.id}
          />
        ))}


      </div>
    </div>
  );
}
