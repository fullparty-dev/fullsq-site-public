'use client';

import { useState } from 'react';

import { HomeHeader } from '@/components/home/HomeHeader';
import ParticipatingTab from '@/components/home/ParticipatingTab';
import HistoryTab from '@/components/home/HistoryTab';
import { CreatePartyButton } from '@/components/ui/create-party-button';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'participating' | 'history'>('participating');

  return (
    <div className="min-h-screen bg-background">
      <HomeHeader 
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
      
      <main className="pt-[91px] pb-8">
        {activeTab === 'participating' ? <ParticipatingTab /> : <HistoryTab />}
      </main>

      <CreatePartyButton />
    </div>
  );
}