// Next.jsのinstrumentation.ts
// サーバー側でSentryを初期化するために必要
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // サーバー側のSentry設定をインポート
    await import('./sentry.server.config');
    
    // 未処理のPromise rejectionをキャッチ
    process.on('unhandledRejection', (reason, promise) => {
      // Sentryに送信
      import('@sentry/nextjs').then((Sentry) => {
        const error = reason instanceof Error 
          ? reason 
          : new Error(String(reason));
        Sentry.captureException(error, {
          tags: {
            source: 'unhandledRejection',
            runtime: 'nodejs',
          },
          extra: {
            promise: String(promise),
          },
        });
      }).catch(() => {
        // Sentryが利用できない場合は無視
      });
    });
    
    // 未処理の例外をキャッチ（念のため）
    process.on('uncaughtException', (error) => {
      // Sentryに送信
      import('@sentry/nextjs').then((Sentry) => {
        Sentry.captureException(error, {
          tags: {
            source: 'uncaughtException',
            runtime: 'nodejs',
          },
        });
      }).catch(() => {
        // Sentryが利用できない場合は無視
      });
      
      // プロセスを終了（通常の動作）
      process.exit(1);
    });
  }
  
  if (process.env.NEXT_RUNTIME === 'edge') {
    // Edge Runtime用の設定（必要に応じて）
    // await import('./sentry.edge.config');
  }
}

