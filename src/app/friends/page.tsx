'use client';


import { Users } from 'lucide-react';

export default function FriendsPage() {
    return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-16 w-16 mx-auto mb-6 opacity-50" />
              <h2 className="text-xl font-semibold mb-4 text-foreground">Friends</h2>
              <p className="mb-8 max-w-md mx-auto">
                この機能は現在開発中です
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
