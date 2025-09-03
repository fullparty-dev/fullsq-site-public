'use client';

import { HomeHeader } from '@/components/home/HomeHeader';
import HistoryTab from '@/components/home/HistoryTab';
import { CreatePartyButton } from '@/components/ui/create-party-button';

export default function HistoryPage() {
  return (
    <div className="min-h-screen bg-background">
      <HomeHeader activeTab="history" />
      
      <main className="pt-[92px] pb-8">
        <HistoryTab />
      </main>

      <CreatePartyButton />
    </div>
  );
}
