'use client';

import { Button } from '@/components/ui/button';

interface LoginRequiredFallbackProps {
  /**
   * 説明文
   */
  description: string;
  /**
   * ログインページへのURL（nextパラメータを含む場合はそのまま指定）
   * @default "/auth/login"
   */
  loginHref?: string;
  /**
   * タイトル
   * @default "ログインが必要です"
   */
  title?: string;
}

/**
 * 認証が必要なページで使用するフォールバックコンポーネント
 * ProtectedAuthGuard の fallback プロップで使用
 */
export function LoginRequiredFallback({
  description,
  loginHref = '/auth/login',
  title = 'ログインが必要です',
}: LoginRequiredFallbackProps) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">{title}</h2>
        <p className="text-muted-foreground mb-4">{description}</p>
        <Button asChild>
          <a href={loginHref}>ログイン</a>
        </Button>
      </div>
    </div>
  );
}

