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
  const { isAuthenticated, isInitialized } = useAuth();
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);

  const handleCreateParty = () => {
    // 認証状態が初期化されるまで待つ
    if (!isInitialized) {
      return;
    }
    
    if (!isAuthenticated) {
      setIsAuthDialogOpen(true);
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
      
      <main className="pt-24 px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            {activeTab === 'participating' ? <ParticipatingTab /> : <HistoryTab />}
          </div>
        </div>
      </main>

      <FloatingActionButton 
        onClick={handleCreateParty} 
        className={!isInitialized ? 'opacity-50 pointer-events-none' : ''}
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