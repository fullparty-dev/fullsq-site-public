'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function HomePage() {
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const handleLogout = async () => {
    try {
      setWorking(true);
      await supabase.auth.signOut();
      setEmail(null);
    } finally {
      setWorking(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function sync() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!mounted) return;
      setEmail(user?.email ?? null);
      setLoading(false);
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null);
    });

    sync();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) return <div>...</div>;

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {email ? (
        <>
          <div>{`ログイン中: ${email}`}</div>
          <button onClick={handleLogout} disabled={working} aria-busy={working}>
            ログアウト
          </button>
        </>
      ) : (
        <>
          <div>未ログイン</div>
          <Link href="/auth/login">ログイン</Link>
        </>
      )}
    </div>
  );
}