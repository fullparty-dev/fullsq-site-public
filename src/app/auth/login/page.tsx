'use client';

import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useState, Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useToast } from '@/components/ui/toast';
import { useAuthStore } from '@/store/authStore';


function LoginPageContent() {
  const [emailOrId, setEmailOrId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { login } = useAuthStore();
  
  // nextパラメータを取得（ログイン後の遷移先）
  const nextPath = searchParams?.get('next');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!emailOrId || !password) {
      toast.error('エラー', 'メールアドレスまたはIDとパスワードを入力してください');
      return;
    }

    setIsLoading(true);
    
    try {
      const error = await login(emailOrId, password);
      
      if (!error) {
        // nextパラメータがあればそこに遷移、なければ/searchに遷移
        // LP（/）の場合は常に/searchに遷移
        const redirectPath = nextPath && nextPath !== '/' ? nextPath : '/search';
        toast.success('ログイン成功', 'リダイレクトします');
        router.push(redirectPath);
      } else {
        toast.error('ログイン失敗', error.message || 'ログインに失敗しました');
      }
    } catch (_error) {
      toast.error('エラー', 'ログイン中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-foreground">
            ログイン
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            アカウントにログインしてください
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="emailOrId" className="text-sm font-medium text-foreground">
                メールアドレスまたはID
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="emailOrId"
                  type="text"
                  placeholder="メールアドレスまたはIDを入力"
                  value={emailOrId}
                  onChange={(e) => setEmailOrId(e.target.value)}
                  className="pl-10 bg-card border-border text-foreground placeholder:text-muted-foreground"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                パスワード
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="パスワードを入力"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 bg-card border-border text-foreground placeholder:text-muted-foreground"
                  required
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

            <Button
              type="submit"
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
              disabled={isLoading}
            >
              {isLoading ? (
                <LoadingSpinner text="ログイン中..." size="sm" inline />
              ) : (
                'ログイン'
              )}
            </Button>
          </form>

          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              アカウントをお持ちでない方は{' '}
              <Link href="/auth/register" className="text-secondary hover:text-secondary/80 underline">
                新規登録
              </Link>
            </p>
            <div className="flex flex-col space-y-1 text-sm">
              <Link href="/auth/forgot-password" className="text-secondary hover:text-secondary/80 underline">
                パスワードを忘れた場合
              </Link>
              <Link href="/auth/resend-email" className="text-secondary hover:text-secondary/80 underline">
                メールが届かない場合
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center">
          <p className="text-muted-foreground">読み込み中...</p>
        </div>
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}