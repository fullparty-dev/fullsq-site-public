'use client';

export const dynamic = 'force-dynamic';

import { HomeHeader } from '@/components/home/HomeHeader';
import ParticipatingTab from '@/components/home/ParticipatingTab';
import { CreatePartyButton } from '@/components/ui/create-party-button';

export default function ParticipatingPage() {
  return (
    <div className="min-h-screen bg-background">
      <HomeHeader activeTab="participating" />
      
      <main className="pt-[92px] pb-8">
        <ParticipatingTab />
      </main>

      <CreatePartyButton hideWhenParticipating />
    </div>
  );
}
