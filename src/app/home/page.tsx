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

    // 認証済みの場合は直接投稿ページに遷移
    // パーティ作成時のチェックは投稿ページ側で行う
    router.push('/post/apex');
  }, [isAuthenticated, router]);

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