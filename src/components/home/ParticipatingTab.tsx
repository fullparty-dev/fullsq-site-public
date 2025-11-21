'use client';

import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useEffect } from 'react';

import PartyStatusManager from '@/components/party/PartyStatusManager';
import { useAuth } from '@/hooks/useAuth';
import { useParties as useParticipatingParties } from '@/hooks/useParticipatingParties';

export default function ParticipatingTab() {
  const { user, isLoggingOut, isAuthenticated } = useAuth();

  // 🎯 リアルタイム専用のパーティ管理（成功後反映）
  const {
    parties,
    loading,
    error,
    refetch: refetchParties
  } = useParticipatingParties();

  // 初回データ取得（ParticipatingTabでのみ実行）
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      refetchParties();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔄 手動更新機能は削除（APIベースで十分）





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
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>ログアウト中...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">読み込み中...</p>
        </div>
      </div>
    );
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
