'use client';

import { Users } from 'lucide-react';
import { CommonHeader } from '@/components/home/HomeHeader';
import { DevelopmentCard } from '@/components/ui/development-card';

export default function FriendsPage() {
    return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/home" showBorder={true} />
      </header>
      
      <main className="pt-[91px] px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            <div className="flex items-center justify-center">
              <DevelopmentCard 
                title="Friends" 
                description="Friends機能は現在開発中です。"
                icon={Users}
                showBackButton={false}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
