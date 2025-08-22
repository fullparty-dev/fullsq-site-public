'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { Mail, Loader2, CheckCircle, XCircle } from 'lucide-react';

function VerifyPageContent() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  // URLパラメータからトークンとメールアドレスを取得
  const token = searchParams.get('token');
  const emailParam = searchParams.get('email');
  const isFromRegistration = !!emailParam; // 新規登録からの遷移かどうか

  const handleTokenVerification = useCallback(async (verificationToken: string) => {
    setIsLoading(true);
    setVerificationStatus('idle');
    
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationToken,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setVerificationStatus('success');
        toast.success('認証成功', 'メールアドレスが正常に認証されました');
        setTimeout(() => {
          router.push('/auth/login');
        }, 2000);
      } else {
        setVerificationStatus('error');
        setErrorMessage(data.error || '認証に失敗しました');
        toast.error('認証失敗', data.error || '認証に失敗しました');
      }
    } catch (error) {
      console.error('Verification error:', error);
      setVerificationStatus('error');
      setErrorMessage('認証中にエラーが発生しました');
      toast.error('エラー', '認証中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  }, [router, toast]);

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [emailParam]);

  useEffect(() => {
    if (token) {
      handleTokenVerification(token);
    }
  }, [token, handleTokenVerification]);

  const handleResendEmail = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    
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
        toast.success('メール送信完了', '確認メールを再送信しました');
      } else {
        toast.error('送信失敗', data.error || 'メールの送信に失敗しました');
      }
    } catch (error) {
      console.error('Resend error:', error);
      toast.error('エラー', 'メール送信中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    if (token) {
      // トークンがある場合は認証処理中
      return (
        <div className="text-center space-y-4">
          {isLoading ? (
            <>
              <Loader2 className="h-12 w-12 animate-spin text-secondary mx-auto" />
              <p className="text-foreground">認証中...</p>
            </>
          ) : verificationStatus === 'success' ? (
            <>
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
              <p className="text-foreground">認証が完了しました！</p>
              <p className="text-muted-foreground">ログインページにリダイレクトします...</p>
            </>
          ) : verificationStatus === 'error' ? (
            <>
              <XCircle className="h-12 w-12 text-destructive mx-auto" />
              <p className="text-foreground">認証に失敗しました</p>
              <p className="text-muted-foreground">{errorMessage}</p>
              <Button
                onClick={() => router.push('/auth/login')}
                className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
              >
                ログインページに戻る
              </Button>
            </>
          ) : null}
        </div>
      );
    }

    // トークンがない場合はメール再送信フォーム
    if (isFromRegistration) {
      // 新規登録後の場合：メールアドレス入力なし、再送信ボタンのみ
      return (
        <>
          <div className="text-center space-y-4">
            <Mail className="h-12 w-12 text-secondary mx-auto" />
            <div className="space-y-2">
              <p className="text-foreground font-medium">メールを確認してください</p>
              <p className="text-muted-foreground text-sm">
                <span className="font-medium">{email}</span> に確認メールを送信しました。
                <br />
                メール内のリンクをクリックして認証を完了してください。
              </p>
            </div>
            
            <Button
              onClick={handleResendEmail}
              className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  送信中...
                </>
              ) : (
                '確認メールを再送信'
              )}
            </Button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              <Link href="/auth/login" className="text-secondary hover:text-secondary/80 underline">
                ログインページに戻る
              </Link>
            </p>
          </div>
        </>
      );
    }

    // 通常の再送信フォーム（メールアドレス入力あり）
    return (
      <>
        <form onSubmit={handleResendEmail} className="space-y-4">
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
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                送信中...
              </>
            ) : (
              '確認メールを再送信'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            <Link href="/auth/login" className="text-secondary hover:text-secondary/80 underline">
              ログインページに戻る
            </Link>
          </p>
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-foreground">
            メール認証
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            {token ? 'メールアドレスの認証を行います' : '確認メールを再送信できます'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {renderContent()}
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              メール認証
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-secondary mx-auto" />
            <p className="text-muted-foreground mt-2">読み込み中...</p>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyPageContent />
    </Suspense>
  );
}
