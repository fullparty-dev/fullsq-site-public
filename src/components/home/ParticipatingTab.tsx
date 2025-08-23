'use client';

import { Users, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { usePartyPolling } from '@/hooks/usePartyPolling';
import { getAuthToken } from '@/lib/auth';
import PartyList from '@/components/search/PartyList';
import PartyStatusManager from '@/components/party/PartyStatusManager';
import { useToast } from '@/components/ui/toast';
// import type { PartyMember } from '@/types/schema';

export default function ParticipatingTab() {
  const { user, isInitialized, isLoggingOut } = useAuth();
  const toast = useToast();

  // リアルタイム接続（フォールバック用）

  // ポーリングを使用してパーティ情報を監視
  const { parties, loading, error, refetch } = usePartyPolling({
    intervalMs: 2000, // 2秒間隔で監視
    onPartyUpdated: (updatedParties) => {
      console.log('📊 ParticipatingTab: ポーリングでパーティが更新されました', { count: updatedParties.length });
    }
  });

  // リアルタイム更新の設定（ログのみ、実際の更新はポーリングに任せる）
  useRealtime({
    onPartyCreated: (newParty) => {
      console.log('🔄 ParticipatingTab: 新しいパーティが作成されました', newParty.id);
      // ポーリングが更新を検出するまで待つ
      refetch();
    },
    
    onPartyUpdated: (updatedParty) => {
      console.log('🔄 ParticipatingTab: パーティが更新されました', updatedParty.id);
      refetch();
    },
    
    onPartyDeleted: (deletedPartyId) => {
      console.log('🔄 ParticipatingTab: パーティが削除されました', deletedPartyId);
      refetch();
    },
    
    onMemberJoined: (partyId, member) => {
      console.log('🔄 ParticipatingTab: メンバーが参加しました', { partyId, memberId: member.userId });
      if (member.userId === user?.id) {
        toast.success('パーティに参加しました！');
      }
      refetch();
    },
    
    onMemberLeft: (partyId, memberId) => {
      console.log('🔄 ParticipatingTab: メンバーが退出しました', { partyId, memberId });
      if (memberId === user?.id) {
        toast.info('パーティから退出しました');
      }
      refetch();
    }
  });

  // パーティ退出ハンドラー
  const handleLeaveParty = async (partyId: string) => {
    if (!user?.id) return;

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

      // 成功時の処理 - 手動でパーティ一覧を再取得
      const party = parties.find(p => p.id === partyId);
      const isHost = party?.hostId === user.id;
      toast.success(isHost ? 'パーティを解散しました' : 'パーティから退出しました');

      // 退出後は手動でパーティ一覧を再取得
      await refetch();

    } catch (error) {
      console.error('パーティ退出エラー:', error);
      toast.error('パーティからの退出に失敗しました', error instanceof Error ? error.message : undefined);
    }
  };

  // 認証状態の確認を最小限に（サーチページと同様）
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-muted-foreground">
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
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>ログアウト中...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>参加中のパーティを読み込み中...</span>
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
            onLeaveParty={() => handleLeaveParty(party.id)}
          />
        ))}

        {/* 既存のパーティカード（参考・詳細情報用） */}
        <div className="flex justify-center">
          <PartyList
            parties={parties}
            users={[]}
            currentUserId={user?.id}
            onLeave={(partyId) => handleLeaveParty(partyId)}
            className="space-y-2 w-full max-w-md"
            gameId="apex"
          />
        </div>
      </div>
    </div>
  );
}
