'use client';

import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuth } from '@/hooks/useAuth';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
  loadingComponent?: React.ReactNode;
}

/**
 * 認証状態の初期化を待ち、認証が必要な場合は適切な処理を行うコンポーネント
 */
export function AuthGuard({ 
  children, 
  fallback, 
  requireAuth = true,
  loadingComponent
}: AuthGuardProps) {
  const { isAuthenticated, isInitialized, user } = useAuth();

  // 認証状態の初期化を待つ
  if (!isInitialized) {
    return loadingComponent || (
      <div className="flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <LoadingSpinner text="読み込み中..." inCard />
          </CardContent>
        </Card>
      </div>
    );
  }

  // 認証が必要な場合のチェック
  if (requireAuth && (!isAuthenticated || !user)) {
    return fallback || null;
  }

  return <>{children}</>;
}

/**
 * 認証が必要なページ用のAuthGuard
 */
export function ProtectedAuthGuard({ 
  children, 
  fallback,
  loadingComponent 
}: Omit<AuthGuardProps, 'requireAuth'>) {
  return (
    <AuthGuard 
      requireAuth={true} 
      fallback={fallback}
      loadingComponent={loadingComponent}
    >
      {children}
    </AuthGuard>
  );
}

/**
 * 認証状態に関係なく表示するページ用のAuthGuard
 */
export function PublicAuthGuard({ 
  children, 
  loadingComponent 
}: Omit<AuthGuardProps, 'requireAuth' | 'fallback'>) {
  return (
    <AuthGuard 
      requireAuth={false}
      loadingComponent={loadingComponent}
    >
      {children}
    </AuthGuard>
  );
}
