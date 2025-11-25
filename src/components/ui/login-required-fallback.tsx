'use client';

import { Button } from '@/components/ui/button';

interface LoginRequiredFallbackProps {
  /**
   * 説明文
   */
  description: string;
  /**
   * ログインページへのURL（nextパラメータを含む場合はそのまま指定）
   * 指定しない場合は現在のページURLが自動的にnextパラメータとして追加される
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
  loginHref,
  title = 'ログインが必要です',
}: LoginRequiredFallbackProps) {
  // loginHrefが指定されていない場合、現在のページURLをnextパラメータとして追加
  const getLoginHref = () => {
    if (loginHref) {
      return loginHref;
    }
    
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname + window.location.search;
      // LPの場合はnextパラメータを追加しない（/searchに遷移）
      if (currentPath === '/') {
        return '/auth/login';
      }
      return `/auth/login?next=${encodeURIComponent(currentPath)}`;
    }
    
    return '/auth/login';
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">{title}</h2>
        <p className="text-muted-foreground mb-4">{description}</p>
        <Button asChild>
          <a href={getLoginHref()}>ログイン</a>
        </Button>
      </div>
    </div>
  );
}


