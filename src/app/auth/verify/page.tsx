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
  
  // URL全体を取得してトークンを抽出（Supabase認証リンク対応）
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const urlToken = currentUrl.match(/[?&]token=([^&]+)/)?.[1];
  const supabaseType = searchParams.get('type');
  
  // Supabase認証リンクからの場合は即座にトークンを設定
  const finalToken = (token || urlToken) && supabaseType === 'signup' ? (token || urlToken) : null;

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
          type: 'signup',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setVerificationStatus('success');
        toast.success('認証成功', data.message || 'メールアドレスが正常に認証されました');
        setTimeout(() => {
          router.push('/home');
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

  // Supabase認証リンクからのリダイレクト処理（最優先）
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const supabaseToken = url.searchParams.get('token');
      const supabaseType = url.searchParams.get('type');
      const emailParam = url.searchParams.get('email');
      
      // デバッグ用：URLの詳細をログ出力
      console.log('認証ページURL解析:', {
        href: window.location.href,
        pathname: window.location.pathname,
        search: window.location.search,
        hash: window.location.hash,
        token: supabaseToken,
        type: supabaseType,
        email: emailParam,
        allParams: Object.fromEntries(url.searchParams.entries())
      });
      
      // Supabase認証リンクからの場合
      if (supabaseToken && supabaseType === 'signup') {
        console.log('Supabase認証トークンを検出:', { token: supabaseToken, type: supabaseType });
        handleTokenVerification(supabaseToken);
        return; // 他の処理をスキップ
      }
      
      // emailパラメータのみがある場合（アカウント作成後のメール送信完了画面）
      if (emailParam && !supabaseToken && !supabaseType && verificationStatus === 'idle') {
        setEmail(emailParam);
        // メール送信完了画面として表示（認証は未完了）
        return;
      }
      
      // フラグメント（#）がある場合の処理
      if (window.location.hash && verificationStatus === 'idle') {
        console.log('フラグメントを検出:', window.location.hash);
        // フラグメントから認証成功を示す情報を確認
        const hash = window.location.hash.substring(1); // #を除去
        const hashParams = new URLSearchParams(hash);
        
        console.log('フラグメントパラメータ:', Object.fromEntries(hashParams.entries()));
        
        // 認証成功を示すフラグメントがある場合は認証完了として扱う
        if (hash.includes('access_token') || hash.includes('success') || hash.includes('verified')) {
          console.log('認証成功フラグメントを検出:', hash.includes('access_token') ? 'access_token' : 'success/verified');
          
          // access_tokenがある場合は自動ログインを試行
          if (hash.includes('access_token')) {
            const hashParams = new URLSearchParams(hash);
            const accessToken = hashParams.get('access_token');
            
            if (accessToken) {
              console.log('自動ログインを試行中...');
              // Supabaseクライアントでセッションを設定（非同期処理）
              (async () => {
                try {
                  const { supabase } = await import('@/lib/supabase');
                  
                  // セッションを手動で設定
                  const session = {
                    access_token: accessToken,
                    refresh_token: hashParams.get('refresh_token') || '',
                    expires_at: parseInt(hashParams.get('expires_at') || '0'),
                    token_type: hashParams.get('token_type') || 'bearer',
                  };
                  
                  console.log('セッション設定を試行:', session);
                  
                  // セッションを設定
                  const { data, error } = await supabase.auth.setSession(session);
                  
                  if (error) {
                    console.error('自動ログインエラー:', error);
                    // エラーが発生した場合は、ログインフォームにリダイレクト
                    toast.error('ログインエラー', '自動ログインに失敗しました。手動でログインしてください。');
                    setTimeout(() => {
                      router.push('/auth/login');
                    }, 2000);
                    return;
                  }
                  
                  console.log('自動ログイン成功:', data);
                  toast.success('ログイン成功', 'メール認証とログインが完了しました');
                  
                  // ログイン状態を確認
                  const { data: { user } } = await supabase.auth.getUser();
                  console.log('現在のユーザー:', user);
                  
                } catch (error) {
                  console.error('自動ログイン処理エラー:', error);
                  toast.error('ログインエラー', '自動ログインに失敗しました。手動でログインしてください。');
                  setTimeout(() => {
                    router.push('/auth/login');
                  }, 2000);
                }
              })();
            }
          }
          
          setVerificationStatus('success');
          toast.success('認証成功', 'メールアドレスが正常に認証されました');
          setTimeout(() => {
            router.push('/home');
          }, 2000);
          return;
        }
      }
    }
  }, [handleTokenVerification, verificationStatus, router, toast]);

  useEffect(() => {
    if (finalToken) {
      handleTokenVerification(finalToken);
    }
  }, [finalToken, handleTokenVerification]);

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
    // トークンがある場合、または認証処理中/完了/エラーの場合は認証関連のUIを表示
    if (finalToken || isLoading || verificationStatus !== 'idle') {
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
                onClick={() => router.push('/home')}
                className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
              >
                ホームページへ
              </Button>
            </>
          ) : null}
        </div>
      );
    }

    // トークンがない場合はメール再送信フォーム
    // 新規登録後の場合は常にメールアドレス入力なしの画面を表示
    return (
      <>
        <div className="text-center space-y-4">
          <Mail className="h-12 w-12 text-secondary mx-auto" />
          <div className="space-y-2">
            <p className="text-foreground font-medium">メールを確認してください</p>
            <p className="text-muted-foreground text-sm">
              {email ? (
                <>
                  <span className="font-medium">{email}</span> に確認メールを送信しました。
                  <br />
                  メール内のリンクをクリックして認証を完了してください。
                </>
              ) : (
                <>
                  確認メールを送信しました。
                  <br />
                  メール内のリンクをクリックして認証を完了してください。
                </>
              )}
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
