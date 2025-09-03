'use client';

import { useAuth } from '@/hooks/useAuth';
import { CommonHeader } from "@/components/home/HomeHeader";
import { DevelopmentCard } from "@/components/ui/development-card";
import { ShoppingBag } from 'lucide-react';

export default function ShopPage() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBorder={true} />
        </header>
        <div className="pt-16 flex items-center justify-center p-4">
          <DevelopmentCard 
            title="ショップ" 
            description="ショップを利用するにはアカウントが必要です。アイテムの購入や管理を行うには、アカウントを作成してログインしてください。"
            icon={ShoppingBag}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <DevelopmentCard 
          title="ショップ" 
          description="ショップ機能は現在開発中です。"
          icon={ShoppingBag}
        />
      </div>
    </div>
  );
}
