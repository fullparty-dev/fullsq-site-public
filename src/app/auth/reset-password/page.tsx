'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { Eye, EyeOff, Lock, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

function ResetPasswordContent() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [hasProcessedToken, setHasProcessedToken] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  // 既存のSupabaseクライアントインスタンスを使用

  // URLパラメータからトークンを取得
  const token = searchParams.get('token');
  const type = searchParams.get('type');
  


  useEffect(() => {
    if (hasProcessedToken) return; // 既に処理済みの場合はスキップ
    
    const verifyResetToken = async () => {
      // URLパラメータからリセットトークンを取得
      const urlToken = searchParams.get('token');
      const urlType = searchParams.get('type');
      
      // フラグメント（#）からもトークンを取得（Supabaseのリダイレクトフロー対応）
      const hash = typeof window !== 'undefined' ? window.location.hash : '';
      const hashToken = hash.match(/[?&]token=([^&]+)/)?.[1];
      const hashType = hash.match(/[?&]type=([^&]+)/)?.[1];
      
      // フラグメントからアクセストークンも取得（Supabaseの認証完了後のリダイレクト）
      const accessToken = hash.match(/access_token=([^&]+)/)?.[1];
      const refreshToken = hash.match(/refresh_token=([^&]+)/)?.[1];
      
      // 利用可能なトークンを決定
      const finalToken = urlToken || hashToken || token;
      const finalType = urlType || hashType || type;
      
      console.log('Reset password URL params:', { 
        urlToken, 
        urlType, 
        hashToken, 
        hashType,
        accessToken,
        refreshToken,
        finalToken, 
        finalType,
        token, 
        type,
        hash,
        fullUrl: typeof window !== 'undefined' ? window.location.href : '',
        searchParams: typeof window !== 'undefined' ? window.location.search : '',
        pathname: typeof window !== 'undefined' ? window.location.pathname : ''
      });
      
      // アクセストークンがある場合（Supabaseが既に認証を完了している）
      if (accessToken && refreshToken) {
        console.log('Access token found - Supabase already authenticated, setting session...');
        setHasProcessedToken(true);
        
        try {
          // セッションを設定
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          if (error) {
            console.error('Session setting error:', error);
            setStatus('error');
            setErrorMessage('セッションの設定に失敗しました');
            toast.error('エラー', 'セッションの設定に失敗しました');
            return;
          }
          
          console.log('Session set successfully:', data);
          setStatus('idle'); // セッション設定成功、パスワード入力画面を表示
          
        } catch (error) {
          console.error('Session setting failed:', error);
          setStatus('error');
          setErrorMessage('セッションの設定に失敗しました');
          toast.error('エラー', 'セッションの設定に失敗しました');
        }
      }
      // リセットトークンがある場合は検証を実行
      else if (finalToken && finalType === 'recovery') {
        try {
          console.log('Verifying reset token...', finalToken.substring(0, 20) + '...');
          setHasProcessedToken(true); // 処理開始フラグを設定
          
          // Supabaseでリセットトークンを検証
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: finalToken,
            type: 'recovery'
          });
          
          if (error) {
            console.error('Token verification error:', error);
            setStatus('error');
            setErrorMessage('パスワードリセットリンクが無効または期限切れです');
            toast.error('エラー', 'パスワードリセットリンクが無効または期限切れです');
            return;
          }
          
          console.log('Token verified successfully:', data);
          setStatus('idle'); // 検証成功、パスワード入力画面を表示
          
        } catch (error) {
          console.error('Token verification failed:', error);
          setStatus('error');
          setErrorMessage('パスワードリセットリンクの検証に失敗しました');
          toast.error('エラー', 'パスワードリセットリンクの検証に失敗しました');
        }
      } else {
        // トークンがない場合は通常のセッションチェック
        setHasProcessedToken(true); // 処理完了フラグを設定
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setStatus('idle');
        } else {
          setStatus('idle');
        }
      }
    };

    verifyResetToken();
  }, [token, type, searchParams, toast, hasProcessedToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!password || !confirmPassword) {
      toast.error('エラー', 'パスワードを入力してください');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('エラー', 'パスワードが一致しません');
      return;
    }

    if (password.length < 6) {
      toast.error('エラー', 'パスワードは6文字以上で入力してください');
      return;
    }

    setIsLoading(true);
    
    try {
      // 現在のセッションを確認
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Session error:', sessionError);
        setStatus('error');
        setErrorMessage('認証セッションの取得に失敗しました');
        toast.error('エラー', '認証セッションの取得に失敗しました');
        return;
      }
      
      if (!session) {
        console.error('No session found');
        setStatus('error');
        setErrorMessage('認証セッションが見つかりません。パスワードリセットリンクが無効または期限切れの可能性があります。');
        toast.error('エラー', '認証セッションが見つかりません。パスワードリセットリンクが無効または期限切れの可能性があります。');
        return;
      }
      
      console.log('Session found, updating password...');
      
      // Supabaseクライアントサイドでパスワードを更新
      const { error } = await supabase.auth.updateUser({
        password: password
      });
      
      if (error) {
        console.error('Password update error:', error);
        setStatus('error');
        setErrorMessage(error.message || 'パスワードの変更に失敗しました');
        toast.error('変更失敗', error.message || 'パスワードの変更に失敗しました');
      } else {
        setStatus('success');
        toast.success('パスワード変更完了', 'パスワードが正常に変更されました');
        setTimeout(() => {
          router.push('/auth/login');
        }, 2000);
      }
    } catch (error) {
      console.error('Reset password error:', error);
      setStatus('error');
      setErrorMessage('パスワード変更中にエラーが発生しました');
      toast.error('エラー', 'パスワード変更中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              エラー
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-4">
              <XCircle className="h-12 w-12 text-destructive mx-auto" />
              <p className="text-foreground">{errorMessage}</p>
              <p className="text-muted-foreground text-sm">
                パスワードリセットリンクが無効な場合は、ログインページから再度パスワードリセットを申請してください。
              </p>
            </div>
            <div className="space-y-2">
              <Link href="/auth/login">
                <Button className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80">
                  ログインページに戻る
                </Button>
              </Link>
              <Link href="/auth/forgot-password">
                <Button variant="outline" className="w-full">
                  パスワードリセットを再申請
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              パスワード変更完了
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-4">
              <CheckCircle className="h-12 w-12 text-[hsl(var(--state-success))] mx-auto" />
              <p className="text-foreground">パスワードが正常に変更されました</p>
              <p className="text-muted-foreground text-sm">ログインページにリダイレクトします...</p>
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
            パスワードを再設定
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            新しいパスワードを入力してください
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                新しいパスワード
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="新しいパスワードを入力"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 bg-card border-border text-foreground placeholder:text-muted-foreground"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            
            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                パスワード確認
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="パスワードを再入力"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 pr-10 bg-card border-border text-foreground placeholder:text-muted-foreground"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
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
                  変更中...
                </>
              ) : (
                'パスワードを変更'
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/auth/login" className="text-sm text-secondary hover:text-secondary/80 underline">
              ログインページに戻る
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              パスワードを再設定
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-secondary mx-auto" />
            <p className="text-muted-foreground mt-2">読み込み中...</p>
          </CardContent>
        </Card>
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
