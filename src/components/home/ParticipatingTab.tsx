'use client';

import { Users } from 'lucide-react';

export default function ParticipatingTab() {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
      <h2 className="text-xl font-semibold mb-4">参加中のパーティ</h2>
      <p className="mb-8 max-w-md mx-auto">
        現在参加中のパーティはありません
      </p>
      <p className="text-sm">
        パーティを探して参加してみましょう
      </p>
    </div>
  );
}
