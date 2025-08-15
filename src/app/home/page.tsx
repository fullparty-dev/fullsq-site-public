'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { HomeHeader } from '@/components/home/HomeHeader';
import ParticipatingTab from '@/components/home/ParticipatingTab';
import HistoryTab from '@/components/home/HistoryTab';
import { FloatingActionButton } from '@/components/ui/floating-action-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'participating' | 'history'>('participating');
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);

  // デバッグ情報を出力
  console.log('🏠 HomePage レンダリング:', { activeTab });

  const handleCreateParty = async () => {
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
      return;
    }
    
    // 参加中パーティのチェック
    try {
      console.log('🔍 参加中パーティチェック開始（ホームページ）');
      const response = await fetch('/api/parties?limit=100');
      
      if (!response.ok) {
        throw new Error('パーティ情報の取得に失敗しました');
      }

      const data = await response.json();
      
      // ログイン中のユーザーIDが含まれるパーティをチェック
      const participatingParties = data.parties.filter((party: { members?: { id: string }[] }) => {
        if (!user?.id) return false;
        return party.members && party.members.some((member: { id: string }) => member.id === user.id);
      });

      if (participatingParties.length > 0) {
        const partyCount = participatingParties.length;
        alert(`既に${partyCount}つのパーティに参加中です。新しいパーティを作成する前に、既存のパーティから退出してください。`);
        return;
      }

      console.log('✅ 参加中パーティチェック完了 - 新規投稿可能（ホームページ）');

    } catch (error) {
      console.error('❌ 参加中パーティチェックエラー（ホームページ）:', error);
      alert('参加中パーティの確認に失敗しました。しばらく時間をおいてから再度お試しください。');
      return;
    }
    
    // デフォルトでapexに遷移
    router.push('/post/apex');
  };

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
      
      <main className="pt-[47px] pb-8">
        {activeTab === 'participating' ? <ParticipatingTab /> : <HistoryTab />}
      </main>

      <FloatingActionButton 
        onClick={handleCreateParty} 
      />

      <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-center">
            アカウントが必要です
          </DialogTitle>
          <DialogDescription className="text-center text-gray-600 mb-6">
            パーティを投稿するには、アカウントにログインする必要があります。
          </DialogDescription>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleLoginClick}
              className="w-full bg-blue-600 hover:bg-blue-700"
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