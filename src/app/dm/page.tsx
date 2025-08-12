'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { MessageSquare, UserPlus } from 'lucide-react';

import { CenteredContainer } from '@/components/layout/CenteredContainer';

export default function DmPage() {
  const { user, isAuthenticated, isInitialized, isLoading } = useAuth();

  if (!isInitialized || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6 flex justify-center">
              <div className="text-muted-foreground">読み込み中...</div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background">
        <main className="px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <MessageSquare className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
                <h2 className="text-xl font-semibold mb-4">DMを利用するにはアカウントが必要です</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  他のユーザーとメッセージをやり取りするには、アカウントを作成してログインしてください。
                </p>
                <Button asChild className="gap-2">
                  <Link href="/auth/login">
                    <UserPlus className="h-4 w-4" />
                    アカウント作成・ログイン
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="py-8">
        <CenteredContainer>
          <div className="pt-6">
            <div className="text-center py-12">
              <MessageSquare className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
              <h2 className="text-xl font-semibold mb-4">DM</h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                DM機能は現在開発中です。
              </p>
            </div>
          </div>
        </CenteredContainer>
      </main>
    </div>
  );
}