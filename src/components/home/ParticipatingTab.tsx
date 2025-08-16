'use client';

import { useEffect, useState } from 'react';
import { Users, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import PartyList from '@/components/search/PartyList';
import { mockUsers } from '@/lib/mockData';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Party } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isInitialized, isLoggingOut } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);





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
      alert('ログインが必要です');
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
      alert('パーティに参加しました！');
      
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
      alert(error instanceof Error ? error.message : 'パーティの参加に失敗しました');
    }
  };

  // パーティ退出ハンドラー
  const handleLeaveParty = async (partyId: string) => {
    if (!user) {
      alert('ログインが必要です');
      return;
    }

    const party = parties.find(p => p.id === partyId);
    if (!party) return;

    const isHost = party.hostId === user.id;
    const confirmed = confirm(
      isHost 
        ? 'このパーティを解散しますか？\n※パーティ全体が削除されます'
        : 'このパーティから退出しますか？'
    );
    if (!confirmed) return;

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
      alert(isHost ? 'パーティを解散しました' : 'パーティから退出しました');
      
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
      alert(error instanceof Error ? error.message : 'パーティからの退出に失敗しました');
    }
  };

  // 全ての参加中パーティから退出するハンドラー
  const handleLeaveAllParties = async () => {
    if (!user || parties.length === 0) return;

    // ホストパーティの数を計算
    const hostParties = parties.filter(party => party.hostId === user.id);

    const confirmed = confirm(
      `参加中の${parties.length}つのパーティから退出しますか？\n` +
      (hostParties.length > 0 ? `※ ${hostParties.length}つのホストパーティは解散されます` : '')
    );
    if (!confirmed) return;

    setRefreshing(true);
    
    try {
      // 全てのパーティから順次退出（ホストも含む）
      for (const party of parties) {
        try {
          const response = await fetch(`/api/party/${party.id}/leave`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${await getAuthToken()}`
            }
          });

          if (!response.ok) {
            const errorData = await response.json();
            console.error(`パーティ ${party.id} からの退出に失敗:`, response.status, errorData);
          }
        } catch (error) {
          console.error(`パーティ ${party.id} からの退出エラー:`, error);
        }
      }

      // 退出完了後、パーティ一覧を再取得
      const leaveResponse = await fetch('/api/parties?limit=100');
      
      if (!leaveResponse.ok) {
        throw new Error(`HTTP error! status: ${leaveResponse.status}`);
      }

      const leaveData = await leaveResponse.json();
      
      // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング（leftAtがnullまたはundefinedのメンバーのみ）
      const participatingParties = leaveData.parties.filter((party: Party) => {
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
      
      alert(`${parties.length}つのパーティから退出しました`);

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
    return (
      <Alert variant="destructive" className="max-w-md mx-auto">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          参加中パーティの読み込みに失敗しました: {error}
        </AlertDescription>
      </Alert>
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

        <div className="flex justify-center">
          <PartyList
            parties={parties}
            users={mockUsers}
            currentUserId={user?.id}
            onJoin={handleJoinParty}
            onLeave={handleLeaveParty}
            className="space-y-2 w-full max-w-md"
            gameId="apex"
          />
        </div>
        
        {/* 全てのパーティから退出ボタン - 一番下に配置 */}
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            onClick={handleLeaveAllParties}
            disabled={refreshing || parties.length === 0}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-red-500 text-white rounded-md hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? '退出中...' : `全てのパーティから退出 (${parties.length}つ)`}
          </button>
        </div>
      </div>
    </div>
  );
}
