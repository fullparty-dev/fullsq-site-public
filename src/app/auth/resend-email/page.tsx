'use client';

import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';

// import { useRouter } from 'next/navigation'; // 未使用のためコメントアウト
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';


export default function ResendEmailPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [rateLimitCooldown, setRateLimitCooldown] = useState(0);
  
  // const router = useRouter(); // 未使用のためコメントアウト
  const toast = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast.error('エラー', 'メールアドレスを入力してください');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setIsEmailSent(true);
        toast.success('メール送信完了', '確認メールを再送信しました');
      } else {
        // レート制限エラーの場合は特別なメッセージを表示
        if (response.status === 429 && data.code === 'rate_limit') {
          const retryAfter = parseInt(data.retryAfter || '60');
          toast.error('送信制限', `${data.error}（${retryAfter}秒後に再試行可能）`);
          
          // レート制限のクールダウンを設定
          setRateLimitCooldown(retryAfter);
          const interval = setInterval(() => {
            setRateLimitCooldown(prev => {
              if (prev <= 1) {
                clearInterval(interval);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        } else {
          toast.error('送信失敗', data.error || 'メールの送信に失敗しました');
        }
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('エラー', 'メール送信中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = () => {
    setIsEmailSent(false);
    setEmail('');
  };

  if (isEmailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              メール送信完了
            </CardTitle>
            <CardDescription className="text-center text-muted-foreground">
              確認メールを再送信しました
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-4">
              <Mail className="h-12 w-12 text-secondary mx-auto" />
              <div className="space-y-2">
                <p className="text-foreground font-medium">メールを確認してください</p>
                <p className="text-muted-foreground text-sm">
                  <span className="font-medium">{email}</span> に確認メールを再送信しました。
                  <br />
                  メール内のリンクをクリックして認証を完了してください。
                  <br />
                  <br />
                  メールが届かない場合は、迷惑メールフォルダもご確認ください。
                </p>
              </div>
            </div>

            <div className="flex flex-col space-y-2">
              <Button
                onClick={handleResend}
                variant="outline"
                className="w-full"
              >
                別のメールアドレスで再送信
              </Button>
              <Link href="/auth/login">
                <Button variant="outline" className="w-full">
                  ログインページに戻る
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-foreground">
            メールが届かない場合
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            メールアドレスを入力して確認メールを再送信してください
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                メールアドレス
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-card border-border text-foreground placeholder:text-muted-foreground"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
              disabled={isLoading || rateLimitCooldown > 0}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  送信中...
                </>
              ) : rateLimitCooldown > 0 ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {rateLimitCooldown}秒後に再試行可能
                </>
              ) : (
                '確認メールを再送信'
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/auth/login" className="inline-flex items-center text-sm text-secondary hover:text-secondary/80">
              <ArrowLeft className="mr-1 h-4 w-4" />
              ログインページに戻る
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
