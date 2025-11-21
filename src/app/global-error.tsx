'use client';

import * as Sentry from '@sentry/nextjs';
import { AlertTriangle, Home } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RefreshSpinner } from '@/components/ui/refresh-spinner';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Sentryにエラーを送信
    Sentry.captureException(error, {
      tags: {
        errorBoundary: 'global-error',
      },
      extra: {
        digest: error.digest,
      },
    });
  }, [error]);

  return (
    <html lang="ja">
      <body>
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <CardTitle className="text-xl">重大なエラーが発生しました</CardTitle>
              <CardDescription>
                申し訳ございません。アプリケーションで重大なエラーが発生しました。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {process.env.NODE_ENV === 'development' && (
                <div className="rounded-md bg-muted p-3 text-sm">
                  <p className="font-medium">開発モード - エラー詳細:</p>
                  <p className="mt-1 text-muted-foreground">{error.message}</p>
                  {error.digest && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      エラーID: {error.digest}
                    </p>
                  )}
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Button onClick={reset} className="w-full">
                  <RefreshSpinner size="md" spinning={false} className="mr-2" />
                  再試行
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.location.href = '/home/participating'}
                  className="w-full"
                >
                  <Home className="mr-2 h-4 w-4" />
                  ホームに戻る
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </body>
    </html>
  );
}
