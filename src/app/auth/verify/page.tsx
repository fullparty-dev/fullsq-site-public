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
  const [rateLimitCooldown, setRateLimitCooldown] = useState(0);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  // URLパラメータからトークンとメールアドレスを取得
  const token = searchParams.get('token');
  const code = searchParams.get('code'); // Supabaseがcodeパラメータでリダイレクトする場合
  const emailParam = searchParams.get('email');

  
  // URL全体を取得してトークンを抽出（Supabase認証リンク対応）
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const urlToken = currentUrl.match(/[?&]token=([^&]+)/)?.[1];
  const urlCode = currentUrl.match(/[?&]code=([^&]+)/)?.[1];
  const supabaseType = searchParams.get('type');
  
  // 認証処理はuseEffectで実行されるため、finalTokenは不要

  const handleTokenVerification = useCallback(async (verificationToken: string) => {
    setIsLoading(true);
    setVerificationStatus('idle');
    
    // デバッグ用ログ
    console.log('Verifying token:', verificationToken.substring(0, 20) + '...');
    
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationToken,
          type: 'signup',
        }),
      });

      const data = await response.json();
      
      // デバッグ用ログ
      console.log('Verification response:', { status: response.status, data });

      if (response.ok) {
        setVerificationStatus('success');
        toast.success('認証成功', data.message || 'メールアドレスが正常に認証されました。ログインページに移動します。');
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

  // 認証処理の実行状態を管理
  const [hasProcessedAuth, setHasProcessedAuth] = useState(false);

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [emailParam]);

  // Supabase認証リンクからのリダイレクト処理（最優先）
  useEffect(() => {
    if (typeof window !== 'undefined' && !hasProcessedAuth) {
      const url = new URL(window.location.href);
      const supabaseToken = url.searchParams.get('token');
      const supabaseCode = url.searchParams.get('code'); // codeパラメータも取得
      const supabaseType = url.searchParams.get('type');
      const emailParam = url.searchParams.get('email');
      
      // デバッグ用ログ
      console.log('URL parameters:', {
        token: supabaseToken,
        code: supabaseCode,
        type: supabaseType,
        email: emailParam,
        fullUrl: window.location.href
      });
      
      // 認証処理の条件をログ出力
      const shouldVerify = (supabaseToken || supabaseCode) && (supabaseType === 'signup' || supabaseCode);
      console.log('Should verify:', shouldVerify, {
        hasToken: !!(supabaseToken || supabaseCode),
        hasType: supabaseType === 'signup',
        hasCode: !!supabaseCode
      });
      
      // エラーパラメータのチェック
      const error = url.searchParams.get('error');
      const errorCode = url.searchParams.get('error_code');
      const errorDescription = url.searchParams.get('error_description');
      
      // 期限切れエラーの処理
      if (error === 'access_denied' && errorCode === 'otp_expired') {
        setVerificationStatus('error');
        setErrorMessage('認証リンクの有効期限が切れています。新しい確認メールを送信してください。');
        toast.error('認証期限切れ', '認証リンクの有効期限が切れています。新しい確認メールを送信してください。');
        setHasProcessedAuth(true);
        return;
      }
      
      // その他のエラーの処理
      if (error) {
        setVerificationStatus('error');
        const errorMsg = errorDescription || error || '認証に失敗しました';
        setErrorMessage(errorMsg);
        toast.error('認証エラー', errorMsg);
        setHasProcessedAuth(true);
        return;
      }
      
      // メール変更確認の場合
      if (supabaseToken && supabaseType === 'email_change') {
        console.log('Email change token detected, redirecting to email change verification page');
        // メール変更確認ページにリダイレクト
        router.push(`/auth/verify-email-change?token=${supabaseToken}&type=${supabaseType}`);
        setHasProcessedAuth(true);
        return;
      }
      
      // Supabase認証リンクからの場合（tokenまたはcodeパラメータに対応）
      // codeパラメータの場合は、Supabaseが既に認証を完了している
      if (supabaseCode) {
        console.log('Code parameter detected - Supabase already verified, showing success');
        setHasProcessedAuth(true);
        setVerificationStatus('success');
        toast.success('認証成功', 'メールアドレスが正常に認証されました。ログインページに移動します。');
        setTimeout(() => {
          router.push('/auth/login');
        }, 2000);
        return;
      }
      
      // tokenパラメータの場合は、手動で認証処理を実行
      if (supabaseToken && supabaseType === 'signup') {
        const verificationToken = supabaseToken;
        if (verificationToken) {
          setHasProcessedAuth(true); // 処理済みフラグを設定
          handleTokenVerification(verificationToken);
        }
        return; // 他の処理をスキップ
      }
      
      // emailパラメータのみがある場合（アカウント作成後のメール送信完了画面）
      if (emailParam && !supabaseToken && !supabaseCode && !supabaseType && verificationStatus === 'idle') {
        setEmail(emailParam);
        setHasProcessedAuth(true);
        // メール送信完了画面として表示（認証は未完了）
        // 認証成功のトーストは表示しない
        return;
      }
      
      // フラグメント（#）がある場合の処理
      if (window.location.hash && verificationStatus === 'idle') {
        // フラグメントから認証成功を示す情報を確認
        const hash = window.location.hash.substring(1); // #を除去

        // メール変更の場合は特別な処理
        if (hash.includes('type=email_change') || hash.includes('email_change')) {
          console.log('Email change detected in hash, redirecting to email change verification');
          const hashToken = hash.match(/[?&]token=([^&]+)/)?.[1];
          if (hashToken) {
            router.push(`/auth/verify-email-change?token=${hashToken}&type=email_change`);
            setHasProcessedAuth(true);
            return;
          }
        }
        
        // 認証成功を示すフラグメントがある場合は認証完了として扱う
        // ただし、新規登録直後の場合は認証成功のトーストを表示しない
        if (hash.includes('access_token') || hash.includes('success') || hash.includes('verified')) {
          setVerificationStatus('success');
          setHasProcessedAuth(true);
          // 新規登録直後の場合は認証成功のトーストを表示しない
          if (!emailParam) {
            toast.success('認証成功', 'メールアドレスが正常に認証されました。ログインページに移動します。');
          }
          setTimeout(() => {
            router.push('/auth/login');
          }, 2000);
          return;
        }
      }
      
      // 何も処理しない場合は処理済みフラグを設定
      setHasProcessedAuth(true);
    }
  }, [hasProcessedAuth, handleTokenVerification, verificationStatus, router, toast]);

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
    } catch (error) {
      console.error('Resend error:', error);
      toast.error('エラー', 'メール送信中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    // トークンがある場合、または認証処理中/完了/エラーの場合は認証関連のUIを表示
    if ((hasProcessedAuth && (token || code)) || isLoading || verificationStatus !== 'idle') {
      return (
        <div className="text-center space-y-4">
          {isLoading ? (
            <>
              <Loader2 className="h-12 w-12 animate-spin text-secondary mx-auto" />
              <p className="text-foreground">認証中...</p>
            </>
          ) : verificationStatus === 'success' ? (
            <>
              <CheckCircle className="h-12 w-12 text-[hsl(var(--state-success))] mx-auto" />
              <p className="text-foreground">認証が完了しました！</p>
              <p className="text-muted-foreground">ログインページにリダイレクトします...</p>
            </>
          ) : verificationStatus === 'error' ? (
            <>
              <XCircle className="h-12 w-12 text-destructive mx-auto" />
              <p className="text-foreground">認証に失敗しました</p>
              <p className="text-muted-foreground">{errorMessage}</p>
              <div className="space-y-2">
                {errorMessage.includes('有効期限が切れています') && email && (
                  <Button
                    onClick={handleResendEmail}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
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
                      '新しい確認メールを送信'
                    )}
                  </Button>
                )}
                <Button
                  onClick={() => router.push('/auth/login')}
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
                >
                  ログインページへ
                </Button>
              </div>
            </>
          ) : null}
        </div>
      );
    }

    // トークンがない場合はメール再送信フォーム
    return (
      <>
        <div className="text-center space-y-4">
          <Mail className="h-12 w-12 text-secondary mx-auto" />
          <div className="space-y-2">
            <p className="text-foreground font-medium">
              {email ? 'メールを確認してください' : 'メール認証'}
            </p>
            <p className="text-muted-foreground text-sm">
              {email ? (
                <>
                  <span className="font-medium">{email}</span> に確認メールを送信しました。
                  <br />
                  メール内のリンクをクリックして認証を完了してください。
                  <br />
                  <span className="text-xs text-muted-foreground mt-2 block">
                    メールが届かない場合は、下のボタンから再送信できます。
                  </span>
                </>
              ) : (
                <>
                  メールアドレスを入力して確認メールを再送信できます。
                </>
              )}
            </p>
          </div>
          
          {!email && (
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
          )}
          
          <Button
            onClick={handleResendEmail}
            className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
            disabled={isLoading || rateLimitCooldown > 0 || !email}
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
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-foreground">
            メール認証
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            {token || code ? 'メールアドレスの認証を行います' : email ? 'メール内のリンクをクリックして認証を完了してください' : '確認メールを再送信できます'}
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
