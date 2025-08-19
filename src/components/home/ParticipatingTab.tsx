'use client';

import { useEffect, useState } from 'react';
import { Users, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import PartyList from '@/components/search/PartyList';
import PartyStatusManager from '@/components/party/PartyStatusManager';

import { useToast } from '@/components/ui/toast';
import { useConfirmModal } from '@/components/ui/confirm-modal';
import type { Party } from '@/types/schema';

// パーティ成立判定関数
const isPartyEstablished = (party: Party): boolean => {
  const activeMembers = party.members?.filter(member => 
    member.leftAt === null || member.leftAt === undefined
  ) || []
  const activeMemberCount = activeMembers.length
  
  // 開始時間の判定（5分前から）
  const isStartTimeReached = () => {
    const startDate = new Date(party.startAt);
    const now = new Date();
    const diffMinutes = Math.floor((startDate.getTime() - now.getTime()) / (1000 * 60));
    return diffMinutes <= 5; // 5分以内なら「今すぐ」と判定
  }
  
  const isFullParty = party.requireFull && activeMemberCount === party.maxMembers
  const isPartialParty = !party.requireFull && activeMemberCount >= 2
  
  return (isFullParty || isPartialParty) && isStartTimeReached()
}

export default function ParticipatingTab() {
  const { user, isInitialized, isLoggingOut } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();
  const { confirmWarning, confirmDestructive } = useConfirmModal();





  // フォーカスイベント管理を削除 - 手動更新のみに変更

  // サーチページと同様に、パブリックなパーティデータを取得してクライアント側でフィルタリング
  useEffect(() => {
    const fetchParties = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch('/api/parties?limit=100');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        

        
        // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング（leftAtがnullまたはundefinedのメンバーのみ）
        const participatingParties = data.parties.filter((party: Party) => {
          if (!user?.id) return false;
          return party.members && party.members.some((member: { user?: { id: string }; id?: string; leftAt?: string | null }) => {
            // APIレスポンスの構造に合わせて型チェック
            if ('user' in member && member.user) {
              // PartyMember型の場合
              return member.user.id === user.id && 
                (member.leftAt === null || member.leftAt === undefined);
            } else if ('id' in member) {
              // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
              return member.id === user.id && 
                (member.leftAt === null || member.leftAt === undefined);
            }
            return false;
          });
        });
        

        
        setParties(participatingParties);

      } catch (err) {
        console.error('パーティ取得エラー:', err);
        setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
        setParties([]);
      } finally {
        setLoading(false);
      }
    };

    // 認証状態が初期化され、ユーザーIDが取得できた場合のみ実行
    if (isInitialized && user?.id) {
      fetchParties();
    }
  }, [user?.id, isInitialized]); // user.idまたはisInitializedが変更された時に再実行



  // パーティ参加ハンドラー
  const handleJoinParty = async (partyId: string) => {
    if (!user) {
      toast.error('ログインが必要です');
      return;
    }

    try {
      const response = await fetch(`/api/party/${partyId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティの参加に失敗しました');
      }

      // 成功時の処理
      toast.success('パーティに参加しました！');
      
      // 参加中パーティ一覧を再取得
      const refreshResponse = await fetch('/api/parties?limit=100');
      
      if (!refreshResponse.ok) {
        throw new Error(`HTTP error! status: ${refreshResponse.status}`);
      }

      const refreshData = await refreshResponse.json();
      
      // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング（leftAtがnullまたはundefinedのメンバーのみ）
      const participatingParties = refreshData.parties.filter((party: Party) => {
        if (!user?.id) return false;
        return party.members && party.members.some((member: { user?: { id: string }; id?: string; leftAt?: string | null }) => {
          // APIレスポンスの構造に合わせて型チェック
          if ('user' in member && member.user) {
            // PartyMember型の場合
            return member.user.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          } else if ('id' in member) {
            // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
            return member.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          }
          return false;
        });
      });
      
      setParties(participatingParties);

    } catch (error) {
      console.error('パーティ参加エラー:', error);
      toast.error('パーティの参加に失敗しました', error instanceof Error ? error.message : undefined);
    }
  };

  // パーティ退出ハンドラー
  const handleLeaveParty = async (partyId: string, skipConfirmation = false) => {
    if (!user) {
      toast.error('ログインが必要です');
      return;
    }

    const party = parties.find(p => p.id === partyId);
    if (!party) return;

    // 確認をスキップしない場合のみモーダル表示
    if (!skipConfirmation) {
      const isHost = party.hostId === user.id;
      const confirmed = await (isHost 
        ? confirmDestructive('パーティ解散の確認', 'このパーティを解散しますか？\n※パーティ全体が削除されます')
        : confirmWarning('パーティ退出の確認', 'このパーティから退出しますか？')
      );
      if (!confirmed) return;
    }

    try {
      const response = await fetch(`/api/party/${partyId}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティからの退出に失敗しました');
      }

      // 成功時の処理
      const isHost = party.hostId === user.id;
      toast.success(isHost ? 'パーティを解散しました' : 'パーティから退出しました');
      
      // 参加中パーティ一覧を再取得
      const refreshResponse = await fetch('/api/parties?limit=100');
      
      if (!refreshResponse.ok) {
        throw new Error(`HTTP error! status: ${refreshResponse.status}`);
      }

      const refreshData = await refreshResponse.json();
      
      // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング（leftAtがnullまたはundefinedのメンバーのみ）
      const participatingParties = refreshData.parties.filter((party: Party) => {
        if (!user?.id) return false;
        return party.members && party.members.some((member: { user?: { id: string }; id?: string; leftAt?: string | null }) => {
          // APIレスポンスの構造に合わせて型チェック
          if ('user' in member && member.user) {
            // PartyMember型の場合
            return member.user.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          } else if ('id' in member) {
            // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
            return member.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          }
          return false;
        });
      });
      
      setParties(participatingParties);

    } catch (error) {
      console.error('パーティ退出エラー:', error);
      toast.error('パーティからの退出に失敗しました', error instanceof Error ? error.message : undefined);
    }
  };

  // 参加中パーティから退出するハンドラー
  const handleLeaveAllParties = async () => {
    if (!user || parties.length === 0) return;

    // 最初のパーティ（ユーザーは一つのパーティにしか参加できない）
    const party = parties[0];
    const isHost = party.hostId === user.id;

    const confirmed = await confirmDestructive(
      'パーティから退出確認',
      '参加中のパーティから退出しますか？\n' +
      (isHost ? '※ホストなのでこのパーティは解散になります' : '')
    );
    if (!confirmed) return;

    setRefreshing(true);
    
    try {
      const response = await fetch(`/api/party/${party.id}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'パーティからの退出に失敗しました');
      }

      // 成功時の処理
      toast.success(isHost ? 'パーティを解散しました' : 'パーティから退出しました');
      
      // 参加中パーティ一覧を再取得
      const refreshResponse = await fetch('/api/parties?limit=100');
      
      if (!refreshResponse.ok) {
        throw new Error(`HTTP error! status: ${refreshResponse.status}`);
      }

      const refreshData = await refreshResponse.json();
      
      // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング（leftAtがnullまたはundefinedのメンバーのみ）
      const participatingParties = refreshData.parties.filter((party: Party) => {
        if (!user?.id) return false;
        return party.members && party.members.some((member: { user?: { id: string }; id?: string; leftAt?: string | null }) => {
          // APIレスポンスの構造に合わせて型チェック
          if ('user' in member && member.user) {
            // PartyMember型の場合
            return member.user.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          } else if ('id' in member) {
            // 古いAPIレスポンス形式の場合（直接Userプロパティを持つ）
            return member.id === user.id && 
              (member.leftAt === null || member.leftAt === undefined);
          }
          return false;
        });
      });
      
      setParties(participatingParties);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setRefreshing(false);
    }
  };

  // 認証状態の確認を最小限に（サーチページと同様）
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>認証状態を確認中...</span>
        </div>
      </div>
    );
  }

  // ログアウト処理中の場合は専用の表示
  if (isLoggingOut) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>ログアウト中...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>参加中のパーティを読み込み中...</span>
        </div>
      </div>
    );
  }

  if (error) {
    toast.error('参加中パーティの読み込みに失敗しました', error);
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

  if (parties.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
        <h2 className="text-xl font-semibold mb-4">参加中のパーティ</h2>
        <p className="mb-8 max-w-md mx-auto">
          {!user ? 'ログインして参加中のパーティを確認しましょう' : '現在参加中のパーティはありません'}
        </p>
        <p className="text-sm">
          {!user ? '' : 'パーティを探して参加してみましょう'}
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
                        party={party}
                        currentUserId={user?.id || ''}
                        onLeaveParty={(skipConfirmation) => handleLeaveParty(party.id, skipConfirmation)}
                      />
                    ))}

                    {/* 既存のパーティカード（参考・詳細情報用） */}

        <div className="flex justify-center">
          <PartyList
            parties={parties}
            users={[]}
            currentUserId={user?.id}
            onJoin={handleJoinParty}
            onLeave={(partyId) => handleLeaveParty(partyId, false)}
            className="space-y-2 w-full max-w-md"
            gameId="apex"
          />
        </div>
        
        {/* 全てのパーティから退出ボタン - パーティ成立時は非表示 */}
        {parties.length > 0 && !parties.some(isPartyEstablished) && (
          <div className="flex justify-center items-center gap-2 mt-6">
            <button
              onClick={handleLeaveAllParties}
              disabled={refreshing || parties.length === 0}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-red-500 text-white rounded-md hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? '退出中...' : 'パーティから退出'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
