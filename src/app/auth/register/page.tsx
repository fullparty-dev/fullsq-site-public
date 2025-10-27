'use client';

import { Eye, EyeOff, Mail, Lock, Loader2, IdCardLanyard } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { useAuthStore } from '@/store/authStore';
import { analytics } from '@/lib/analytics';


export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    displayID: ''
  });
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [displayIDStatus, setDisplayIDStatus] = useState<'idle' | 'checking' | 'available' | 'unavailable' | 'error'>('idle');
  const [displayIDMessage, setDisplayIDMessage] = useState('');
  const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'unavailable' | 'error'>('idle');
  const [emailMessage, setEmailMessage] = useState('');
  
  const router = useRouter();
  const toast = useToast();
  const { signup } = useAuthStore();
  
  // デバウンス用のタイマー
  const displayIDCheckTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // displayIDが変更された場合、デバウンス付きで重複チェックを実行
    if (field === 'displayID') {
      // 既存のタイマーをクリア
      if (displayIDCheckTimeoutRef.current) {
        clearTimeout(displayIDCheckTimeoutRef.current);
      }
      
      // 500ms後にチェックを実行
      displayIDCheckTimeoutRef.current = setTimeout(() => {
        checkDisplayIDAvailability(value);
      }, 500);
    }
    
    // emailが変更された場合、重複チェックを実行
    if (field === 'email') {
      checkEmailAvailability(value);
    }
  };

  const checkDisplayIDAvailability = async (displayID: string) => {
    if (!displayID) {
      setDisplayIDStatus('idle');
      setDisplayIDMessage('');
      return;
    }

    if (displayID.length < 3) {
      setDisplayIDStatus('unavailable');
      setDisplayIDMessage('IDは3文字以上で入力してください');
      return;
    }

    // 文字種チェック
    const displayIDRegex = /^[a-zA-Z0-9._-]+$/;
    if (!displayIDRegex.test(displayID)) {
      setDisplayIDStatus('unavailable');
      setDisplayIDMessage('IDは英数字、ドット(.)、アンダースコア(_)、ハイフン(-)のみ使用できます');
      return;
    }

    // 先頭・末尾の特殊文字チェック
    if (displayID.startsWith('.') || displayID.startsWith('_') || displayID.startsWith('-')) {
      setDisplayIDStatus('unavailable');
      setDisplayIDMessage('IDの先頭にドット(.)、アンダースコア(_)、ハイフン(-)は使用できません');
      return;
    }

    if (displayID.endsWith('.') || displayID.endsWith('_') || displayID.endsWith('-')) {
      setDisplayIDStatus('unavailable');
      setDisplayIDMessage('IDの末尾にドット(.)、アンダースコア(_)、ハイフン(-)は使用できません');
      return;
    }

    // 連続する特殊文字チェック
    const consecutiveSpecialChars = /[._-]{2,}/;
    if (consecutiveSpecialChars.test(displayID)) {
      setDisplayIDStatus('unavailable');
      setDisplayIDMessage('ドット、アンダースコア、ハイフンを連続して使用することはできません');
      return;
    }

    // 数字のみのチェック
    const numbersOnly = /^\d+$/;
    if (numbersOnly.test(displayID)) {
      setDisplayIDStatus('unavailable');
      setDisplayIDMessage('IDは数字のみにすることはできません');
      return;
    }

    setDisplayIDStatus('checking');
    setDisplayIDMessage('確認中...');

    try {
      // タイムアウトを設定してレースコンディションを防ぐ
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10秒タイムアウト
      
      const response = await fetch(`/api/user/displayid/check?id=${encodeURIComponent(displayID)}`, {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      const data = await response.json();

      if (data.available) {
        setDisplayIDStatus('available');
        setDisplayIDMessage(data.message);
      } else {
        setDisplayIDStatus('unavailable');
        setDisplayIDMessage(data.message);
      }
    } catch (_error) {
      if (_error instanceof Error && _error.name === 'AbortError') {
        setDisplayIDStatus('error');
        setDisplayIDMessage('確認がタイムアウトしました。再度お試しください。');
      } else {
        setDisplayIDStatus('error');
        setDisplayIDMessage('確認中にエラーが発生しました');
      }
    }
  };

  const checkEmailAvailability = async (email: string) => {
    if (!email || !email.includes('@')) {
      setEmailStatus('idle');
      setEmailMessage('');
      return;
    }

    setEmailStatus('checking');
    setEmailMessage('確認中...');

    try {
      const response = await fetch(`/api/user/email/check?email=${encodeURIComponent(email)}`);
      const data = await response.json();

      if (data.available) {
        setEmailStatus('available');
        setEmailMessage(data.message);
      } else {
        setEmailStatus('unavailable');
        setEmailMessage(data.message);
      }
    } catch {
      setEmailStatus('error');
      setEmailMessage('確認中にエラーが発生しました');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password || !formData.confirmPassword || !formData.displayID) {
      toast.error('エラー', 'すべての項目を入力してください');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('エラー', 'パスワードが一致しません');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('エラー', 'パスワードは6文字以上で入力してください');
      return;
    }

    if (!agreedToTerms) {
      toast.error('エラー', '利用規約に同意してください');
      return;
    }

    // IDのバリデーション
    const displayIDRegex = /^[a-zA-Z0-9._-]+$/;
    if (!displayIDRegex.test(formData.displayID)) {
      toast.error('エラー', 'IDは英数字、ドット(.)、アンダースコア(_)、ハイフン(-)のみ使用できます');
      return;
    }

    // 先頭・末尾の特殊文字チェック
    if (formData.displayID.startsWith('.') || formData.displayID.startsWith('_') || formData.displayID.startsWith('-')) {
      toast.error('エラー', 'IDの先頭にドット(.)、アンダースコア(_)、ハイフン(-)は使用できません');
      return;
    }

    if (formData.displayID.endsWith('.') || formData.displayID.endsWith('_') || formData.displayID.endsWith('-')) {
      toast.error('エラー', 'IDの末尾にドット(.)、アンダースコア(_)、ハイフン(-)は使用できません');
      return;
    }

    // 連続する特殊文字チェック
    const consecutiveSpecialChars = /[._-]{2,}/;
    if (consecutiveSpecialChars.test(formData.displayID)) {
      toast.error('エラー', 'ドット、アンダースコア、ハイフンを連続して使用することはできません');
      return;
    }

    // 数字のみのチェック
    const numbersOnly = /^\d+$/;
    if (numbersOnly.test(formData.displayID)) {
      toast.error('エラー', 'IDは数字のみにすることはできません');
      return;
    }

    if (formData.displayID.length < 3) {
      toast.error('エラー', 'IDは3文字以上で入力してください');
      return;
    }

    if (formData.displayID.length > 20) {
      toast.error('エラー', 'IDは20文字以下で入力してください');
      return;
    }

    if (displayIDStatus !== 'available') {
      toast.error('エラー', '利用可能なIDを入力してください');
      return;
    }

    if (emailStatus !== 'available') {
      toast.error('エラー', '利用可能なメールアドレスを入力してください');
      return;
    }

    setIsLoading(true);
    
    try {
      const error = await signup(formData.email, formData.password, formData.displayID);
      
      if (!error) {
        // Google Analytics 4 イベント追跡
        analytics.trackUserRegistration('temp_user_id', 'email');
        
        toast.success('登録成功', '確認メールを送信しました。メールボックスをご確認ください。');
        router.push(`/auth/verify?email=${encodeURIComponent(formData.email)}`);
      } else {
        toast.error('登録失敗', error.message || 'アカウント登録に失敗しました');
      }
    } catch (_error) {
      // エラーログは既にtoastで表示されるため、console.logは不要
      toast.error('エラー', '登録中にエラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-foreground">
            新規登録
          </CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            新しいアカウントを作成してください
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label htmlFor="displayID" className="text-sm font-medium text-foreground">
                ID
              </label>
              <div className="relative">
                <IdCardLanyard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="displayID"
                  type="text"
                  placeholder="ユーザーIDを入力"
                  value={formData.displayID}
                  onChange={(e) => handleInputChange('displayID', e.target.value)}
                  className={`pl-10 bg-card border-border text-foreground placeholder:text-muted-foreground text-sm ${
                                    displayIDStatus === 'available' ? 'border-[hsl(var(--state-success))]' :
displayIDStatus === 'unavailable' ? 'border-[hsl(var(--state-error))]' :
displayIDStatus === 'checking' ? 'border-[hsl(var(--state-warning))]' : ''
                  }`}
                  required
                />
              </div>
              <p className="text-xs text-muted-foreground text-[9px] sm:text-xs">
                英数字、ドット(.)、アンダースコア(_)、ハイフン(-)が使用できます
              </p>
              {displayIDMessage && (
                <p className={`text-xs ${
                                  displayIDStatus === 'available' ? 'text-[hsl(var(--state-success))]' :
displayIDStatus === 'unavailable' ? 'text-[hsl(var(--state-error))]' :
displayIDStatus === 'checking' ? 'text-[hsl(var(--state-warning))]' :
'text-[hsl(var(--state-error))]'
                }`}>
                  {displayIDMessage}
                </p>
              )}
            </div>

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
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={`pl-10 bg-card border-border text-foreground placeholder:text-muted-foreground text-sm ${
                                    emailStatus === 'available' ? 'border-[hsl(var(--state-success))]' :
emailStatus === 'unavailable' ? 'border-[hsl(var(--state-error))]' :
emailStatus === 'checking' ? 'border-[hsl(var(--state-warning))]' : ''
                  }`}
                  required
                />
              </div>
              {emailMessage && (
                <p className={`text-xs ${
                                  emailStatus === 'available' ? 'text-[hsl(var(--state-success))]' :
emailStatus === 'unavailable' ? 'text-[hsl(var(--state-error))]' :
displayIDStatus === 'checking' ? 'text-[hsl(var(--state-warning))]' :
'text-[hsl(var(--state-error))]'
                }`}>
                  {emailMessage}
                </p>
              )}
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
                  placeholder="パスワードを入力（6文字以上）"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="pl-10 pr-10 bg-card border-border text-foreground placeholder:text-muted-foreground text-sm"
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
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  className="pl-10 pr-10 bg-card border-border text-foreground placeholder:text-muted-foreground text-sm"
                  required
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

            <div className="space-y-2 my-3">
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={agreedToTerms}
                  onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
                  className="mt-1"
                />
                <label htmlFor="terms" className="text-xs text-muted-foreground leading-relaxed">
                  <Link href="/terms?from=register" className="text-secondary hover:text-secondary/80 underline">
                    利用規約
                  </Link>
                  、
                  <Link href="/privacy-policy?from=register" className="text-secondary hover:text-secondary/80 underline">
                    プライバシーポリシー
                  </Link>
                  、
                  <Link href="/cookies?from=register" className="text-secondary hover:text-secondary/80 underline">
                    クッキーポリシー
                  </Link>
                  を読んで同意します
                </label>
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
                  登録中...
                </>
              ) : (
                'アカウント作成'
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              既にアカウントをお持ちの方は{' '}
              <Link href="/auth/login" className="text-secondary hover:text-secondary/80 underline">
                ログイン
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
