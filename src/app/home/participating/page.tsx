'use client';

import { HomeHeader } from '@/components/home/HomeHeader';
import ParticipatingTab from '@/components/home/ParticipatingTab';
import { CreatePartyButton } from '@/components/ui/create-party-button';
import { useRequireAuth } from '@/hooks/useRequireAuth';

export default function ParticipatingPage() {
  const { isReady } = useRequireAuth();

  if (!isReady) {
    return <div>Loading...</div>; // Display loading state while auth check is in progress
  }

  return (
    <div className="min-h-screen bg-background">
      <HomeHeader activeTab="participating" />
      
      <main className="pt-[92px] pb-8">
        <ParticipatingTab />
      </main>

      <CreatePartyButton />
    </div>
  );
}
