'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { CheckCircle, XCircle, Loader2, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabase';

function VerifyEmailChangeContent() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [hasProcessed, setHasProcessed] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  useEffect(() => {
    if (hasProcessed) return;
    
    const verifyEmailChange = async () => {
      const token = searchParams.get('token');
      const type = searchParams.get('type');
      const completed = searchParams.get('completed');
      
      console.log('Email change verification params:', { token, type, completed });
      
      // メール変更完了の場合（LPからリダイレクトされた場合）
      if (completed === 'true') {
        console.log('Email change completed, updating database and frontend');
        setHasProcessed(true);
        setStatus('loading');
        
        try {
          // セッションを手動で更新してUSER_UPDATEDイベントをトリガー
          await supabase.auth.refreshSession();
          console.log('Session refreshed after email change completion');
          
          // 現在のユーザー情報を取得
          const { data: { user }, error: userError } = await supabase.auth.getUser();
          if (userError || !user) {
            setStatus('error');
            setErrorMessage('ユーザー情報の取得に失敗しました');
            return;
          }
          
          setNewEmail(user.email || '');
          
          // Prismaのusersテーブルも更新
          try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.access_token) {
              const response = await fetch('/api/user/update-email', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  newEmail: user.email,
                }),
              });
              
              if (!response.ok) {
                console.error('Failed to update email in database:', await response.text());
              }
            }
          } catch (error) {
            console.error('Error updating email in database:', error);
          }
          
          setStatus('success');
          toast.success('メール変更完了', 'メールアドレスが正常に変更されました');
          
          // フロントエンドの状態を強制的に更新
          try {
            // ページをリロードしてフロントエンドの状態を更新
            setTimeout(() => {
              window.location.href = '/account';
            }, 2000);
          } catch (error) {
            console.warn('Failed to reload page:', error);
            // フォールバック: 通常のリダイレクト
            setTimeout(() => {
              router.push('/account');
            }, 3000);
          }
          
        } catch (error) {
          console.error('Email change completion failed:', error);
          setStatus('error');
          setErrorMessage('メール変更の完了処理に失敗しました');
          toast.error('エラー', 'メール変更の完了処理に失敗しました');
        }
        return;
      }
      
      if (!token || type !== 'email_change') {
        setHasProcessed(true);
        setStatus('error');
        setErrorMessage('無効なメール変更リンクです');
        return;
      }

      try {
        console.log('Verifying email change token...');
        setHasProcessed(true);
        
        // Supabaseでメール変更トークンを検証
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'email_change'
        });
        
        if (error) {
          console.error('Email change verification error:', error);
          setStatus('error');
          setErrorMessage('メール変更リンクが無効または期限切れです');
          toast.error('エラー', 'メール変更リンクが無効または期限切れです');
          return;
        }
        
        console.log('Email change verified successfully:', data);
        
        // セッションを手動で更新してUSER_UPDATEDイベントをトリガー
        try {
          await supabase.auth.refreshSession();
          console.log('Session refreshed after email change verification');
        } catch (refreshError) {
          console.warn('Session refresh failed:', refreshError);
        }
        
        // 新しいメールアドレスを取得
        if (data.user?.email) {
          setNewEmail(data.user.email);
          
          // Prismaのusersテーブルも更新
          try {
            // 認証トークンを取得
            const { data: { session } } = await supabase.auth.getSession();
            if (!session?.access_token) {
              console.error('Auth token not available for Prisma update.');
              // エラーを返さずに続行、ユーザーはログイン後にデータが同期されることを期待
            } else {
              const response = await fetch('/api/user/update-email', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  newEmail: data.user.email,
                }),
              });
              
              if (!response.ok) {
                console.error('Failed to update email in database:', await response.text());
              }
            }
          } catch (error) {
            console.error('Error updating email in database:', error);
          }
        }
        
        setStatus('success');
        toast.success('メール変更完了', 'メールアドレスが正常に変更されました');
        
        // フロントエンドの状態を強制的に更新
        try {
          // ページをリロードしてフロントエンドの状態を更新
          setTimeout(() => {
            window.location.href = '/account';
          }, 2000);
        } catch (error) {
          console.warn('Failed to reload page:', error);
          // フォールバック: 通常のリダイレクト
          setTimeout(() => {
            router.push('/account');
          }, 3000);
        }
        
      } catch (error) {
        console.error('Email change verification failed:', error);
        setStatus('error');
        setErrorMessage('メール変更の確認に失敗しました');
        toast.error('エラー', 'メール変更の確認に失敗しました');
      }
    };

    verifyEmailChange();
  }, [hasProcessed, searchParams, router, toast]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              メール変更確認中
            </CardTitle>
            <CardDescription className="text-center text-muted-foreground">
              メールアドレスの変更を確認しています...
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-secondary mx-auto" />
            <p className="text-muted-foreground mt-4">しばらくお待ちください...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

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
                メール変更リンクが無効な場合は、設定ページから再度メール変更を申請してください。
              </p>
            </div>
            <div className="space-y-2">
              <Link href="/account">
                <Button className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80">
                  アカウントページに戻る
                </Button>
              </Link>
              <Link href="/settings">
                <Button variant="outline" className="w-full">
                  設定ページに戻る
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
            メール変更完了
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            メールアドレスが正常に変更されました
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            <CheckCircle className="h-12 w-12 text-[hsl(var(--state-success))] mx-auto" />
            <div className="space-y-2">
              <p className="text-foreground font-medium">メールアドレスが変更されました</p>
              {newEmail && (
                <div className="flex items-center justify-center space-x-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{newEmail}</span>
                </div>
              )}
              <p className="text-muted-foreground text-sm">
                アカウントページにリダイレクトします...
              </p>
            </div>
          </div>
          
          <div className="mt-6 text-center">
            <Link href="/account" className="text-sm text-secondary hover:text-secondary/80 underline">
              今すぐアカウントページに移動
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailChangePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-foreground">
              メール変更確認中
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-secondary mx-auto" />
            <p className="text-muted-foreground mt-2">読み込み中...</p>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyEmailChangeContent />
    </Suspense>
  );
}
