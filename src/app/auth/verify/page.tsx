'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function VerifyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('メール認証を確認中...');

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // URLパラメータからトークンを取得
        const token = searchParams.get('token') || new URLSearchParams(window.location.search).get('token');
        const type = searchParams.get('type') || new URLSearchParams(window.location.search).get('type');

        // トークンがない場合は、Supabaseの認証状態を確認
        if (!token) {
          const { data: { session } } = await supabase.auth.getSession();
          
          if (session?.user) {
            setStatus('success');
            setMessage('メール認証が完了しました！');
            
            // 3秒後にホームページにリダイレクト
            setTimeout(() => {
              router.push('/home');
            }, 3000);
            return;
          } else {
            setStatus('error');
            setMessage('無効な認証リンクです。');
            return;
          }
        }

        if (type !== 'signup') {
          setStatus('error');
          setMessage('無効な認証リンクです。');
          return;
        }

        // Supabaseでメール認証を完了
        const { error } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'signup'
        });

        if (error) {
          setStatus('error');
          setMessage('メール認証に失敗しました。もう一度お試しください。');
        } else {
          setStatus('success');
          setMessage('メール認証が完了しました！');
          
          // 3秒後にホームページにリダイレクト
          setTimeout(() => {
            router.push('/home');
          }, 3000);
        }
      } catch {
        setStatus('error');
        setMessage('メール認証中にエラーが発生しました。');
      }
    };

    verifyEmail();
  }, [searchParams, router]);

  const getStatusIcon = () => {
    switch (status) {
      case 'verifying':
        return <Loader2 className="h-12 w-12 animate-spin text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-12 w-12 text-green-500" />;
      case 'error':
        return <XCircle className="h-12 w-12 text-red-500" />;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="text-center">メール認証</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="flex justify-center">
            {getStatusIcon()}
          </div>
          <p className="text-muted-foreground">{message}</p>
          
          {status === 'error' && (
            <div className="space-y-2">
              <Button asChild className="w-full">
                <Link href="/auth/login">
                  ログインページに戻る
                </Link>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <Link href="/auth/register">
                  新規登録ページに戻る
                </Link>
              </Button>
            </div>
          )}
          
          {status === 'success' && (
            <p className="text-sm text-muted-foreground">
              自動的にホームページに移動します...
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-center">メール認証</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="flex justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
            </div>
            <p className="text-muted-foreground">読み込み中...</p>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyPageContent />
    </Suspense>
  );
}
