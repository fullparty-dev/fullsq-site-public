'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HomeHeader } from '@/components/home/HomeHeader';
import ParticipatingTab from '@/components/home/ParticipatingTab';
import HistoryTab from '@/components/home/HistoryTab';
import { FloatingActionButton } from '@/components/ui/floating-action-button';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'participating' | 'history'>('participating');
  const router = useRouter();

  const handleCreateParty = () => {
    // デフォルトでapexに遷移
    router.push('/post/apex');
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

      <FloatingActionButton onClick={handleCreateParty} />
    </div>
  );
}