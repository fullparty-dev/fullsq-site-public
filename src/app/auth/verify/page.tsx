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
        // デバッグ: URLパラメータを確認
        console.log('🔍 現在のURL:', window.location.href);
        console.log('🔍 searchParams:', Object.fromEntries(searchParams.entries()));
        console.log('🔍 window.location.search:', window.location.search);
        console.log('🔍 window.location.hash:', window.location.hash);
        
        // フラグメント（#）内のエラー情報を確認
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const error = hashParams.get('error');
        const errorCode = hashParams.get('error_code');
        const errorDescription = hashParams.get('error_description');
        
        // フラグメントパラメータから認証情報を取得
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const tokenType = hashParams.get('type');
        
        console.log('🔍 フラグメントパラメータ:', { error, errorCode, errorDescription });
        console.log('🔍 認証情報:', { accessToken: accessToken ? '存在' : 'なし', refreshToken: refreshToken ? '存在' : 'なし', tokenType });
        
        // エラーがある場合は処理
        if (error) {
          console.error('認証エラー:', { error, errorCode, errorDescription });
          setStatus('error');
          
          if (errorCode === 'otp_expired') {
            setMessage('メールリンクの有効期限が切れています。新しいメールを送信してください。');
          } else if (error === 'access_denied') {
            setMessage('アクセスが拒否されました。もう一度お試しください。');
          } else {
            setMessage(`認証エラー: ${errorDescription || error}`);
          }
          return;
        }
        
        // URLパラメータからトークンを取得
        const token = searchParams.get('token') || new URLSearchParams(window.location.search).get('token');
        const type = searchParams.get('type') || new URLSearchParams(window.location.search).get('type');
        
        // Supabaseの標準的なパラメータも確認
        const urlAccessToken = searchParams.get('access_token');
        const urlRefreshToken = searchParams.get('refresh_token');
        
        console.log('🔍 取得したパラメータ:', { token, type, urlAccessToken, urlRefreshToken });

        // トークンがない場合は、Supabaseの認証状態を確認
        if (!token && !accessToken && !urlAccessToken) {
          const { data: { session } } = await supabase.auth.getSession();
          
          if (session?.user) {
            setStatus('success');
            setMessage('メール認証が完了しました！');
            
            // 保存したメールアドレスをクリア
            if (typeof window !== 'undefined') {
              localStorage.removeItem('pendingEmail');
            }
            
            // 認証成功時の処理を改善
            setTimeout(() => {
              // 複数の方法でリダイレクトを試行
              try {
                // まずrouter.pushを試行
                router.push('/home');
                
                // フォールバック: window.locationを使用
                setTimeout(() => {
                  if (window.location.pathname !== '/home') {
                    window.location.href = '/home';
                  }
                }, 1000);
              } catch (_redirectError) {
                // エラーが発生した場合は直接window.locationを使用
                window.location.href = '/home';
              }
            }, 2000); // 2秒後にリダイレクト
            return;
          } else {
            setStatus('error');
            setMessage('無効な認証リンクです。');
            return;
          }
        }

        // access_tokenがある場合は、Supabaseのセッションを設定
        if ((accessToken && refreshToken) || (urlAccessToken && urlRefreshToken)) {
          const finalAccessToken = accessToken || urlAccessToken;
          const finalRefreshToken = refreshToken || urlRefreshToken;
          
          console.log('🔍 セッション設定開始:', { finalAccessToken: finalAccessToken ? '存在' : 'なし', finalRefreshToken: finalRefreshToken ? '存在' : 'なし' });
          
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: finalAccessToken!,
            refresh_token: finalRefreshToken!
          });
          
          if (sessionError) {
            console.error('セッション設定エラー:', sessionError);
            setStatus('error');
            setMessage('メール認証に失敗しました。もう一度お試しください。');
            return;
          }
          
          console.log('🔍 セッション設定成功');
          setStatus('success');
          setMessage('メール認証が完了しました！');
          
          // 保存したメールアドレスをクリア
          if (typeof window !== 'undefined') {
            localStorage.removeItem('pendingEmail');
          }
          
          // 認証成功時の処理を改善
          setTimeout(() => {
            // 複数の方法でリダイレクトを試行
            try {
              // まずrouter.pushを試行
              router.push('/home');
              
              // フォールバック: window.locationを使用
              setTimeout(() => {
                if (window.location.pathname !== '/home') {
                  window.location.href = '/home';
                }
              }, 1000);
            } catch (_redirectError) {
              // エラーが発生した場合は直接window.locationを使用
              window.location.href = '/home';
            }
          }, 2000); // 2秒後にリダイレクト
          return;
        }

        if (type !== 'signup') {
          setStatus('error');
          setMessage('無効な認証リンクです。');
          return;
        }

        // tokenがnullの場合はエラー
        if (!token) {
          setStatus('error');
          setMessage('無効な認証リンクです。');
          return;
        }

        // Supabaseでメール認証を完了
        const { error: verifyError } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'signup'
        });

        if (verifyError) {
          console.error('verifyOtpエラー:', verifyError);
          setStatus('error');
          setMessage('メール認証に失敗しました。もう一度お試しください。');
        } else {
          setStatus('success');
          setMessage('メール認証が完了しました！');
          
          // 保存したメールアドレスをクリア
          if (typeof window !== 'undefined') {
            localStorage.removeItem('pendingEmail');
          }
          
          // 認証成功時の処理を改善
          setTimeout(() => {
            // 複数の方法でリダイレクトを試行
            try {
              // まずrouter.pushを試行
              router.push('/home');
              
              // フォールバック: window.locationを使用
              setTimeout(() => {
                if (window.location.pathname !== '/home') {
                  window.location.href = '/home';
                }
              }, 1000);
            } catch (_redirectError) {
              // エラーが発生した場合は直接window.locationを使用
              window.location.href = '/home';
            }
          }, 2000); // 2秒後にリダイレクト
        }
      } catch (authError) {
        console.error('認証処理エラー:', authError);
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
              {message.includes('有効期限が切れています') && (
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={async () => {
                    try {
                      // 新しいメール送信の処理
                      const email = localStorage.getItem('pendingEmail');
                      if (email) {
                        const { error: resendError } = await supabase.auth.resend({
                          type: 'signup',
                          email: email
                        });
                        if (resendError) {
                          setMessage('メール送信に失敗しました。もう一度お試しください。');
                        } else {
                          setMessage('新しいメールを送信しました。メールボックスを確認してください。');
                        }
                      } else {
                        setMessage('メールアドレスが見つかりません。新規登録ページからやり直してください。');
                      }
                    } catch (_resendAuthError) {
                      setMessage('メール送信に失敗しました。もう一度お試しください。');
                    }
                  }}
                >
                  新しいメールを送信
                </Button>
              )}
            </div>
          )}
          
          {status === 'success' && (
            <p className="text-sm text-muted-foreground">
              自動的にホームページに移動します...
              <br />
              <span className="text-xs">他のデバイスで開いているページも自動で移動します</span>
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
