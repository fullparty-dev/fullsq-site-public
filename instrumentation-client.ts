// Sentryクライアント側設定
// Next.js 15+では、Turbopack対応のためinstrumentation-client.tsを使用
// 
// withSentryConfigを使っている場合でも、カスタム設定（リプレイ、エラー除外など）を
// 適用するには、ここで初期化する必要があります。
import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || 
  'https://641bfee66038d7523eceecb47a12ed46@o4510259699253248.ingest.us.sentry.io/4510259716882432';

Sentry.init({
  dsn: SENTRY_DSN,
  
  // 環境設定
  environment: process.env.NODE_ENV || 'production',
  release: process.env.NEXT_PUBLIC_APP_VERSION || 'fullsq@1.0.0',
  
  // トレース設定（パフォーマンス監視）
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 1.0 : 1.0,
  
  // セッションリプレイ
  replaysSessionSampleRate: 0.1, // 10%のセッションをリプレイ
  replaysOnErrorSampleRate: 1.0, // エラー発生時は100%リプレイ
  
  // エラー除外設定
  ignoreErrors: [
    // ブラウザ拡張機能によるエラーを除外
    'ResizeObserver loop limit exceeded',
    'Non-Error promise rejection captured',
    'chrome-extension://',
    'moz-extension://',
  ],
  
  // URLパターンで除外
  denyUrls: [
    /extensions\//i,
    /^chrome:\/\//i,
    /^chrome-extension:\/\//i,
  ],
  
  // デバッグモード（開発環境のみ）
  debug: process.env.NODE_ENV === 'development',
  
  // 初期スコープの設定
  initialScope: {
    tags: {
      component: 'client',
    },
  },
  
  // 統合設定
  integrations: [
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
  
  // エラー前処理
  beforeSend(event, hint) {
    // 開発環境ではコンソールに出力
    if (process.env.NODE_ENV === 'development') {
      console.error('Sentry Event:', event);
      console.error('Sentry Hint:', hint);
    }
    
    return event;
  },
});

// ナビゲーション計測のためのフック
// Next.js 15+でナビゲーションを計測するために必要
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

