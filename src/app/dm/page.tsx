'use client';

import { Mail } from 'lucide-react';

import { CommonHeader } from "@/components/home/HomeHeader";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";
import { DevelopmentCard } from "@/components/ui/development-card";

export default function DmPage() {
  const fallback = (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <DevelopmentCard 
          title="DM" 
          description="DMを利用するにはアカウントが必要です。他のユーザーとメッセージをやり取りするには、アカウントを作成してログインしてください。"
          icon={Mail}
        />
      </div>
    </div>
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBorder={true} />
        </header>
        <div className="pt-16 flex items-center justify-center p-4">
          <DevelopmentCard 
            title="DM" 
            description="DM機能は現在開発中です。"
            icon={Mail}
          />
        </div>
      </div>
    </ProtectedAuthGuard>
  );
}