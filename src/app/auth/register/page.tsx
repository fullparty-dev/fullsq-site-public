'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorMessage } from '@/components/ui/error-message';
import DevEmailHelper from '@/components/DevEmailHelper';
import Link from 'next/link';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayId, setDisplayId] = useState('');
  const [displayIdInput, setDisplayIdInput] = useState('');
  const [localError, setLocalError] = useState('');
  const [isCheckingDisplayId, setIsCheckingDisplayId] = useState(false);
  const [displayIdStatus, setDisplayIdStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [displayIdError, setDisplayIdError] = useState<string>('');
  
  const { signup, isLoading, error, clearError, isAuthenticated } = useAuth();

  // 既にログインしている場合はホームにリダイレクト
  useEffect(() => {
    if (isAuthenticated) {
      // リダイレクトはuseAuthフック内で処理される
    }
  }, [isAuthenticated]);

  // エラーが変更されたらローカルエラーを更新
  useEffect(() => {
    if (error) {
      setLocalError(error.message);
    }
  }, [error]);

  // サービスIDの一意性チェック
  const checkDisplayId = async (id: string) => {
    if (!id || id.length < 2) {
      setDisplayIdStatus('idle');
      return;
    }

    const fullId = id.startsWith('@') ? id : `@${id}`;
    setIsCheckingDisplayId(true);
    setDisplayIdStatus('checking');

    try {
      const response = await fetch(`/api/user/displayid/check?id=${encodeURIComponent(fullId)}`);
      const data = await response.json();

      if (response.ok) {
        if (data.reason === 'validation_error') {
          // バリデーションエラーの場合は、エラーメッセージを表示
          setDisplayIdStatus('invalid');
          setDisplayIdError(data.message);
        } else {
          setDisplayIdStatus(data.available ? 'available' : 'taken');
          setDisplayIdError('');
        }
      } else {
        setDisplayIdStatus('idle');
      }
    } catch (error) {
      console.error('DisplayID check error:', error);
      setDisplayIdStatus('idle');
    } finally {
      setIsCheckingDisplayId(false);
    }
  };

  // サービスIDの変更を監視
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      checkDisplayId(displayIdInput);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [displayIdInput]);

  // 入力値から@付きのサービスIDを生成
  useEffect(() => {
    const fullId = displayIdInput.startsWith('@') ? displayIdInput : `@${displayIdInput}`;
    setDisplayId(fullId);
  }, [displayIdInput]);

  const validateForm = () => {
    if (!email || !password || !confirmPassword || !displayId) {
      setLocalError('すべての項目を入力してください');
      return false;
    }

    if (password !== confirmPassword) {
      setLocalError('パスワードが一致しません');
      return false;
    }

    if (password.length < 6) {
      setLocalError('パスワードは6文字以上で入力してください');
      return false;
    }

    if (displayId.length < 3) {
      setLocalError('サービスIDは3文字以上で入力してください');
      return false;
    }

    if (displayIdStatus !== 'available') {
      setLocalError('利用可能なサービスIDを入力してください');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    clearError();

    if (!validateForm()) {
      return;
    }

    const authError = await signup(email, password, displayId);
    if (authError) {
      setLocalError(authError.message);
    } else {
      // メール認証待ちの場合
      setLocalError('確認メールを送信しました。メールボックスを確認して、メール内のリンクをクリックしてアカウントを有効化してください。\n\n※ メールが届かない場合は、Supabaseダッシュボードの「Authentication > Users」でユーザーを手動で確認することもできます。\n\n※ 本番環境ではメール送信に制限がある場合があります。');
    }
  };

  const getDisplayIdStatusIcon = () => {
    switch (displayIdStatus) {
      case 'checking':
        return <Loader2 className="h-4 w-4 animate-spin text-gray-400" />;
      case 'available':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'taken':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'invalid':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getDisplayIdStatusText = () => {
    switch (displayIdStatus) {
      case 'checking':
        return 'チェック中...';
      case 'available':
        return '利用可能';
      case 'taken':
        return '既に使用されています';
      case 'invalid':
        return displayIdError || '形式が正しくありません';
      default:
        return '';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-foreground">
            アカウント作成
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            または{' '}
            <Link
              href="/auth/login"
              className="font-medium text-primary hover:text-primary/80"
            >
              既存のアカウントにログイン
            </Link>
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* メールアドレス */}
            <div>
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1"
              />
            </div>

            {/* サービスID */}
            <div>
              <Label htmlFor="displayId">サービスID</Label>
              <div className="relative mt-1">
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
                    @
                  </span>
                  <Input
                    id="displayId"
                    name="displayId"
                    type="text"
                    required
                    placeholder="username"
                    value={displayIdInput.replace(/^@/, '')}
                    onChange={(e) => setDisplayIdInput(e.target.value)}
                    className="rounded-l-none pr-10"
                  />
                </div>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  {getDisplayIdStatusIcon()}
                </div>
              </div>
              {displayIdStatus !== 'idle' && (
                <p className={`mt-1 text-sm ${
                  displayIdStatus === 'available' ? 'text-green-600' :
                  displayIdStatus === 'taken' ? 'text-red-600' :
                  'text-muted-foreground'
                }`}>
                  {getDisplayIdStatusText()}
                </p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                サービスIDは一意である必要があります
              </p>
            </div>

            {/* パスワード */}
            <div>
              <Label htmlFor="password">パスワード</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                placeholder="6文字以上"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1"
              />
            </div>

            {/* パスワード確認 */}
            <div>
              <Label htmlFor="confirmPassword">パスワード確認</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                placeholder="パスワードを再入力"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <ErrorMessage 
            error={localError} 
            onDismiss={() => setLocalError('')}
          />

          <div>
            <Button
              type="submit"
              disabled={isLoading || displayIdStatus !== 'available' || isCheckingDisplayId}
              className="w-full"
            >
              {isLoading ? 'アカウント作成中...' : 'アカウント作成'}
            </Button>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            アカウント作成により、<Link href="/terms" className="text-primary hover:text-primary/80">利用規約</Link>と
            <Link href="/privacy" className="text-primary hover:text-primary/80">プライバシーポリシー</Link>に同意したものとみなされます。
          </div>
        </form>

        {/* 開発環境用ヘルパー */}
        <DevEmailHelper />
        
        {/* 本番環境での手動確認手順 */}
        {process.env.NODE_ENV === 'production' && (
          <Card className="w-full max-w-md mx-auto mt-4">
            <CardHeader>
              <CardTitle className="text-sm">メールが届かない場合</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2">
              <p>本番環境ではメール送信に制限がある場合があります。</p>
              <p>以下の手順で手動確認できます：</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Supabaseダッシュボードにログイン</li>
                <li>Authentication → Users に移動</li>
                <li>該当ユーザーを選択</li>
                <li>Actions → Confirm email をクリック</li>
              </ol>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
