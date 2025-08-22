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
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  // 既存のSupabaseクライアントインスタンスを使用

  // URLパラメータからトークンを取得
  const token = searchParams.get('token');
  const type = searchParams.get('type');
  
  // Supabase認証リンクからのトークンも取得
  const [supabaseToken, setSupabaseToken] = useState<string | null>(null);

  useEffect(() => {
    // デバッグ用ログ
    console.log('Reset password page loaded');
    console.log('URL:', window.location.href);
    console.log('Token from searchParams:', token);
    console.log('Type from searchParams:', type);
    
    // Supabase認証リンクからのリダイレクト処理
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const urlToken = url.searchParams.get('token');
      const urlType = url.searchParams.get('type');
      
      console.log('URL token:', urlToken);
      console.log('URL type:', urlType);
      
      // Supabase認証リンクからの場合
      if (urlToken && urlType === 'recovery') {
        console.log('Supabase recovery link detected');
        setSupabaseToken(urlToken);
        setStatus('idle');
        return;
      }
      
      // 通常のURLパラメータの場合
      if (token && type === 'recovery') {
        console.log('Normal recovery link detected');
        setStatus('idle');
        return;
      }
      
            // フラグメント（#）がある場合の処理（Supabase認証成功後）
      if (window.location.hash && window.location.hash.includes('access_token')) {
        console.log('Hash with access token detected');
        
        // フラグメントからトークンを取得
        const hash = window.location.hash.substring(1);
        const hashParams = new URLSearchParams(hash);
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        
        console.log('Hash params:', { accessToken: !!accessToken, refreshToken: !!refreshToken });
        
        if (accessToken) {
          // フラグメントから直接セッションを設定
          console.log('Setting session from hash immediately...');
          supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || '',
          }).then(({ data, error }) => {
            if (error) {
              console.error('Session set error:', error);
              // 403エラーの場合は、セッションが既に設定されている可能性
              if (error.message.includes('Auth session missing') || error.message.includes('403')) {
                console.log('Session might already be set, checking again...');
                // 少し待ってからセッションを確認
                setTimeout(() => {
                  supabase.auth.getSession().then(({ data: { session }, error: sessionError }) => {
                    console.log('Session recheck result:', { hasSession: !!session, error: !!sessionError });
                    if (sessionError) {
                      console.error('Session recheck error:', sessionError);
                      setStatus('error');
                      setErrorMessage('認証セッションの確認に失敗しました');
                    } else if (session) {
                      console.log('Session found after error');
                      setStatus('idle');
                    } else {
                      console.log('Still no session found after error');
                      setStatus('error');
                      setErrorMessage('認証セッションの設定に失敗しました');
                    }
                  });
                }, 1000); // 1秒待機
              } else {
                setStatus('error');
                setErrorMessage('認証セッションの設定に失敗しました');
              }
            } else if (data.session) {
              console.log('Session set successfully');
              setStatus('idle');
            } else {
              console.log('No session in response');
              setStatus('error');
              setErrorMessage('認証セッションの設定に失敗しました');
            }
          });
        } else {
          setStatus('error');
          setErrorMessage('認証セッションが見つかりません');
        }
        return;
      }
      
      // 既存のセッションを確認
      supabase.auth.getSession().then(({ data: { session }, error }) => {
        if (error) {
          console.error('Session get error:', error);
        } else if (session) {
          console.log('Existing session found');
          setStatus('idle');
          return;
        }
        
        // セッションがない場合
        if (!token && !urlToken) {
          console.log('No token found, showing error');
          setStatus('error');
          setErrorMessage('無効なリンクです');
        }
      });
    }
  }, [token, type]);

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
        setErrorMessage('認証セッションが見つかりません');
        toast.error('エラー', '認証セッションが見つかりません');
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
            </div>
            <Link href="/auth/login">
              <Button className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80">
                ログインページに戻る
              </Button>
            </Link>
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
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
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
