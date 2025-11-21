// Sentryクライアント側設定
import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || 
  'https://641bfee66038d7523eceecb47a12ed46@o4510259699253248.ingest.us.sentry.io/4510259716882432';

Sentry.init({
  dsn: SENTRY_DSN,
  
  // 環境設定
  environment: process.env.NODE_ENV || 'production',
  release: process.env.NEXT_PUBLIC_APP_VERSION || 'fullsq@1.0.0',
  
  // トレース設定（パフォーマンス監視）
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 1.0 : 1.0, // 本番環境では100%サンプリング
  
  // セッションリプレイ（オプション、必要に応じて有効化）
  replaysSessionSampleRate: 0.1, // 10%のセッションをリプレイ
  replaysOnErrorSampleRate: 1.0, // エラー発生時は100%リプレイ
  
  // エラー除外設定
  ignoreErrors: [
    // ブラウザ拡張機能によるエラーを除外
    'ResizeObserver loop limit exceeded',
    'Non-Error promise rejection captured',
    // ネットワークエラー（オフラインなど）は送信する（本番環境では全て送信）
    // 'NetworkError',
    // 'Failed to fetch',
    // Chrome拡張機能のエラー
    'chrome-extension://',
    'moz-extension://',
  ],
  
  // URLパターンで除外（必要に応じて）
  denyUrls: [
    // ブラウザ拡張機能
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
      // リプレイ設定
      maskAllText: false, // テキストをマスクしない（必要に応じて変更）
      blockAllMedia: false, // メディアをブロックしない
    }),
    // 注意: captureUnhandledRejectionsIntegrationはSentry v8以降ではデフォルトで有効なため不要
    // 未処理のPromise rejectionは自動的にキャッチされます
  ],
  
  // エラー前処理
  beforeSend(event, hint) {
    // 開発環境ではコンソールに出力
    if (process.env.NODE_ENV === 'development') {
      console.error('Sentry Event:', event);
      console.error('Sentry Hint:', hint);
    }
    
    // 本番環境では全てのエラーを送信
    return event;
  },
});

