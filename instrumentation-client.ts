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
    // React Server Componentsのストリーミング接続エラー（ネットワーク問題による）
    'Connection closed.',
    // Next.jsチャンクファイルの読み込み失敗（ネットワーク問題による）
    'Failed to load chunk',
  ],
  
  // URLパターンで除外
  denyUrls: [
    /extensions\//i,
    /^chrome:\/\//i,
    /^chrome-extension:\/\//i,
  ],
  
  // デバッグモード（必要に応じて有効化）
  // デバッグログを有効化する場合は、環境変数 SENTRY_DEBUG=true を設定
  debug: process.env.SENTRY_DEBUG === 'true',
  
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
  beforeSend(event, _hint) {
    // React Server Componentsのストリーミング接続エラーを除外
    if (event.exception?.values) {
      for (const exception of event.exception.values) {
        const errorValue = exception.value || '';
        
        // ネットワーク問題によるエラーを除外
        if (errorValue.includes('Connection closed.') || 
            (exception.type === 'Error' && errorValue === 'Connection closed.')) {
          return null;
        }
        
        // Next.jsチャンクファイルの読み込み失敗を除外
        if (errorValue.includes('Failed to load chunk')) {
          return null;
        }
      }
    }
    
    // 開発環境では送信をスキップ（エラーログを減らす）
    if (process.env.NODE_ENV === 'development') {
      // 開発環境では送信しない（nullを返すと送信がスキップされる）
      return null;
    }
    
    return event;
  },
  
  // 開発環境でのネットワークエラーを無視
  beforeSendTransaction(event) {
    if (process.env.NODE_ENV === 'development') {
      return null;
    }
    return event;
  },
});

// ナビゲーション計測のためのフック
// Next.js 15+でナビゲーションを計測するために必要
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

