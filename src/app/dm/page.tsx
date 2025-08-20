'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { CommonHeader } from "@/components/home/HomeHeader";
import { Mail, UserPlus } from 'lucide-react';



export default function DmPage() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader />
        </header>
        <main className="pt-16 px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <Mail className="!h-16 !w-16 mx-auto mb-6 text-muted-foreground opacity-50" style={{ height: '64px', width: '64px' }} />
                <h2 className="text-xl font-semibold mb-4 text-foreground">DMを利用するにはアカウントが必要です</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  他のユーザーとメッセージをやり取りするには、アカウントを作成してログインしてください。
                </p>
                <Button asChild className="gap-2">
                  <Link href="/auth/login">
                    <UserPlus className="!h-4 !w-4" style={{ height: '16px', width: '16px' }} />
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
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader />
      </header>
      <main className="pt-16 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="pt-6">
            <div className="text-center py-12">
                              <Mail className="!h-16 !w-16 mx-auto mb-6 text-muted-foreground opacity-50" style={{ height: '64px', width: '64px' }} />
              <h2 className="text-xl font-semibold mb-4 text-foreground">DM</h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                DM機能は現在開発中です。
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}