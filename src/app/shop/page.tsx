'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';

import { Button } from '@/components/ui/button';
import { CenteredContainer } from '@/components/layout/CenteredContainer';
import { ShoppingBag, UserPlus } from 'lucide-react';

export default function ShopPage() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      setLoading(false);
    };
    getUser();
  }, [supabase.auth]);

  if (loading) {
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

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <main className="px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <ShoppingBag className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
                <h2 className="text-xl font-semibold mb-4">ショップを利用するにはアカウントが必要です</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  アイテムの購入や管理を行うには、アカウントを作成してログインしてください。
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
              <ShoppingBag className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
              <h2 className="text-xl font-semibold mb-4">ショップ</h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                ショップ機能は現在開発中です。
              </p>
            </div>
          </div>
        </CenteredContainer>
      </main>
    </div>
  );
}
