'use client';

import { useEffect, useState } from 'react';
import { Users, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import PartyList from '@/components/search/PartyList';
import { mockUsers } from '@/lib/mockData';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Party } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isInitialized, isAuthenticated } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // デバッグ情報を出力
  console.log('🔄 ParticipatingTab レンダリング:', {
    isInitialized,
    isAuthenticated,
    user: user?.id,
    loading,
    partiesCount: parties.length,
    error
  });

  // コンポーネントのマウント/アンマウントを追跡
  useEffect(() => {
    console.log('🎯 ParticipatingTab マウント');
    return () => {
      console.log('🎯 ParticipatingTab アンマウント');
    };
  }, []);

  // サーチページと同様に、パブリックなパーティデータを取得してクライアント側でフィルタリング
  useEffect(() => {
    console.log('🚀 ParticipatingTab useEffect 実行');
    
    const fetchParties = async () => {
      try {
        setLoading(true);
        setError(null);
        
        console.log('🔍 パーティ取得開始（参加中フィルタリング用）');
        const response = await fetch('/api/parties?limit=100');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('✅ パーティ取得完了:', data.parties.length, '件');
        
        // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング
        const participatingParties = data.parties.filter((party: { members?: { id: string }[] }) => {
          if (!user?.id) return false;
          return party.members && party.members.some((member: { id: string }) => member.id === user.id);
        });
        
        console.log('🎯 参加中パーティフィルタリング結果:', participatingParties.length, '件');
        setParties(participatingParties);

      } catch (err) {
        console.error('❌ パーティ取得エラー:', err);
        setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
        setParties([]);
      } finally {
        setLoading(false);
      }
    };

    // 即座に実行
    fetchParties();

    // ページがフォーカスされた時に再取得
    const handleFocus = () => {
      console.log('📱 ページフォーカス - 参加中パーティを再取得');
      // フォーカス時はリフレッシュモードで実行
      const refreshParties = async () => {
        try {
          setRefreshing(true);
          setError(null);
          
          const response = await fetch('/api/parties?limit=100');
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const data = await response.json();
          
          // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング
          const participatingParties = data.parties.filter((party: { members?: { id: string }[] }) => {
            if (!user?.id) return false;
            return party.members && party.members.some((member: { id: string }) => member.id === user.id);
          });
          
          console.log('✅ フォーカス時参加中パーティ取得完了:', participatingParties.length, '件');
          setParties(participatingParties);

        } catch (err) {
          console.error('❌ フォーカス時パーティ取得エラー:', err);
          setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
          setParties([]);
        } finally {
          setRefreshing(false);
        }
      };
      
      refreshParties();
    };

    window.addEventListener('focus', handleFocus);

    // クリーンアップ
    return () => {
      console.log('🧹 ParticipatingTab useEffect クリーンアップ');
      window.removeEventListener('focus', handleFocus);
    };
  }, [user?.id]); // user.idが変更された時に再実行



  // パーティ参加ハンドラー
  const handleJoinParty = (partyId: string) => {
    console.log('参加するパーティ:', partyId);
    // TODO: 実際のAPI呼び出しを実装
    alert(`パーティ ${partyId} に参加しました！`);
  };

  // 手動リフレッシュハンドラー
  const handleRefresh = () => {
    setRefreshing(true);
    // データを再取得
    const fetchParties = async () => {
      try {
        setError(null);
        
        const response = await fetch('/api/parties?limit=100');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // ログイン中のユーザーIDが含まれるパーティのみをフィルタリング
        const participatingParties = data.parties.filter((party: { members?: { id: string }[] }) => {
          if (!user?.id) return false;
          return party.members && party.members.some((member: { id: string }) => member.id === user.id);
        });
        
        setParties(participatingParties);

      } catch (err) {
        setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
        setParties([]);
      } finally {
        setRefreshing(false);
      }
    };

    fetchParties();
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
        <div className="flex justify-center items-center gap-2 mb-4">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            更新
          </button>
        </div>
        <div className="flex justify-center">
          <PartyList
            parties={parties}
            users={mockUsers}
            currentUserId={user?.id}
            onJoin={handleJoinParty}
            className="space-y-2 w-full max-w-md"
            gameId="apex"
          />
        </div>
      </div>
    </div>
  );
}
