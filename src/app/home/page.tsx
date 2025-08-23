'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

import { HomeHeader } from '@/components/home/HomeHeader';
import ParticipatingTab from '@/components/home/ParticipatingTab';
import HistoryTab from '@/components/home/HistoryTab';
import { CreatePartyButton } from '@/components/ui/floating-action-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import type { Party } from '@/types/schema';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'participating' | 'history'>('participating');
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const toast = useToast();

  const handleCreateParty = useCallback(async () => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }
    
    // 参加中パーティのチェック
    try {
      const response = await fetch('/api/parties?limit=100');
      
      if (!response.ok) {
        throw new Error('パーティ情報の取得に失敗しました');
      }

      const data = await response.json();
      
      // ログイン中のユーザーIDが含まれるパーティをチェック（leftAtがnullまたはundefinedのメンバーのみ）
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

      if (participatingParties.length > 0) {
        const partyCount = participatingParties.length;
        toast.warning(`既に${partyCount}つのパーティに参加中です`, '新しいパーティを作成する前に、既存のパーティから退出してください。');
        return;
      }

      // パーティ作成中のチェック（ホストとして作成中のパーティ）
      const hostingParties = data.parties.filter((party: Party) => {
        return party.hostId === user?.id && party.status !== 'ended';
      });

      if (hostingParties.length > 0) {
        const partyCount = hostingParties.length;
        toast.warning(`既に${partyCount}つのパーティを作成中です`, '新しいパーティを作成する前に、既存のパーティを終了してください。');
        return;
      }

    } catch (error) {
      console.error('参加中パーティチェックエラー:', error);
      toast.error('参加中パーティの確認に失敗しました', 'しばらく時間をおいてから再度お試しください。');
      return;
    }
    
    // デフォルトでapexに遷移
    router.push('/post/apex');
  }, [isAuthenticated, user?.id, router, toast]);

  const handleLoginClick = () => {
    setIsAuthDialogOpen(false);
    router.push('/auth/login');
  };

  const handleSignupClick = () => {
    setIsAuthDialogOpen(false);
    router.push('/auth/register');
  };

  return (
    <div className="min-h-screen bg-background">
      <HomeHeader 
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
      
      <main className="pt-[91px] pb-8">
        {activeTab === 'participating' ? <ParticipatingTab /> : <HistoryTab />}
      </main>

      <CreatePartyButton onClick={handleCreateParty} />

      <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            アカウントが必要です
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground mb-6">
            パーティを投稿するには、アカウントにログインする必要があります。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLoginClick}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              ログイン
            </Button>
            <Button 
              onClick={handleSignupClick}
              variant="outline"
              className="w-full"
            >
              新規登録
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}