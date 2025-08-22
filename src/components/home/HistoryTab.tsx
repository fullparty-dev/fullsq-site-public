'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { History, UserPlus } from 'lucide-react';

export default function HistoryTab() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="text-center py-12">
        <History className="!h-16 !w-16 mx-auto mb-6 text-muted-foreground opacity-50" style={{ height: '64px', width: '64px' }} />
        <h2 className="text-xl font-semibold mb-4 text-foreground">マッチ履歴を利用するにはアカウントが必要です</h2>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">
          パーティ参加履歴を確認するには、アカウントを作成してログインしてください。
        </p>
      </div>
    );
  }

  return (
    <div className="text-center py-12 text-muted-foreground">
      <History className="h-16 w-16 mx-auto mb-6 opacity-50" />
      <h2 className="text-xl font-semibold mb-4">マッチ履歴</h2>
      <p className="mb-8 max-w-md mx-auto">
        マッチ履歴がありません
      </p>
      <p className="text-sm">
        パーティに参加すると履歴が表示されます
      </p>
    </div>
  );
}
