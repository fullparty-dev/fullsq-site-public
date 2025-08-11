'use client';

import { History } from 'lucide-react';

export default function HistoryTab() {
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
