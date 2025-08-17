'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import Link from 'next/link';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayId, setDisplayId] = useState('');
  const [displayIdInput, setDisplayIdInput] = useState('');
  const [isCheckingDisplayId, setIsCheckingDisplayId] = useState(false);
  const [displayIdStatus, setDisplayIdStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [displayIdError, setDisplayIdError] = useState<string>('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  
  const { signup, isLoading, error, clearError, isAuthenticated } = useAuth();
  const toast = useToast();

  // 既にログインしている場合はホームにリダイレクト
  useEffect(() => {
    if (isAuthenticated) {
      // リダイレクトはuseAuthフック内で処理される
    }
  }, [isAuthenticated]);

  // エラーが変更されたらトーストで表示
  useEffect(() => {
    if (error) {
      toast.error('アカウント作成に失敗しました', error.message);
    }
  }, [error, toast]);

  // サービスIDの一意性チェック
  const checkDisplayId = async (id: string) => {
    // クリーンなIDを取得（@を除去）
    const cleanId = id.replace(/^@+/, '');
    
    if (!cleanId || cleanId.length < 2) {
      setDisplayIdStatus('idle');
      return;
    }

    const fullId = `@${cleanId}`;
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

  // 入力値から@なしのサービスIDを生成（データベース保存用）
  useEffect(() => {
    let cleanId = displayIdInput;
    
    // @を除去
    cleanId = cleanId.replace(/^@+/, '');
    
    setDisplayId(cleanId);
  }, [displayIdInput]);

  const validateForm = () => {
    if (!email || !password || !confirmPassword || !displayId) {
      toast.error('入力エラー', 'すべての項目を入力してください');
      return false;
    }

    if (!agreeToTerms) {
      toast.error('入力エラー', '利用規約とプライバシーポリシーに同意してください');
      return false;
    }

    if (password !== confirmPassword) {
      toast.error('入力エラー', 'パスワードが一致しません');
      return false;
    }

    if (password.length < 6) {
      toast.error('入力エラー', 'パスワードは6文字以上で入力してください');
      return false;
    }

    if (displayId.length < 3) {
      toast.error('入力エラー', 'サービスIDは3文字以上で入力してください');
      return false;
    }

    if (displayIdStatus !== 'available') {
      toast.error('入力エラー', '利用可能なサービスIDを入力してください');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (!validateForm()) {
      return;
    }

    const authError = await signup(email, password, displayId);
    if (authError) {
      toast.error('アカウント作成に失敗しました', authError.message);
    } else {
      // メール認証待ちの場合 - 無期限で表示
      toast.success('確認メールを送信しました', 'メールボックスを確認して、メール内のリンクをクリックしてアカウントを有効化してください。\n\n※ メールリンクの有効期限は1時間です。', 0);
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



          <div>
            <Button
              type="submit"
              disabled={isLoading || displayIdStatus !== 'available' || isCheckingDisplayId || !agreeToTerms}
              className="w-full"
            >
              {isLoading ? 'アカウント作成中...' : 'アカウント作成'}
            </Button>
          </div>

                      <div className="space-y-4">
              {/* 利用規約同意チェックボックス */}
              <div className="flex items-start space-x-2">
                <input
                  type="checkbox"
                  id="agreeToTerms"
                  checked={agreeToTerms}
                  onChange={(e) => setAgreeToTerms(e.target.checked)}
                  className="mt-1 h-4 w-4 text-primary border-gray-300 rounded focus:ring-primary focus:ring-2"
                />
                <label htmlFor="agreeToTerms" className="text-sm text-muted-foreground">
                  <Link href="/terms" className="text-primary hover:text-primary/80 underline font-medium">利用規約</Link>、
                  <Link href="/privacy-policy" className="text-primary hover:text-primary/80 underline font-medium">プライバシーポリシー</Link>、
                  <Link href="/cookies" className="text-primary hover:text-primary/80 underline font-medium">Cookieポリシー</Link>を確認し、内容に同意します
                </label>
              </div>

          </div>
        </form>
      </div>
    </div>
  );
}
