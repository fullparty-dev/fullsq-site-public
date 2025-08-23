'use client';

import { useAuth } from '@/hooks/useAuth';
import { DevelopmentCard } from '@/components/ui/development-card';
import { History } from 'lucide-react';

export default function HistoryTab() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center p-4">
        <DevelopmentCard 
          title="マッチ履歴" 
          description="マッチ履歴を利用するにはアカウントが必要です。\nパーティ参加履歴を確認するには、アカウントを作成してログインしてください。"
          icon={History}
          showBackButton={false}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-4">
      <DevelopmentCard 
        title="マッチ履歴" 
        description="マッチ履歴機能は現在開発中です。"
        icon={History}
        showBackButton={false}
      />
    </div>
  );
}
