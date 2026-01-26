// Sentryサーバー側設定
import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.SENTRY_DSN || 
  process.env.NEXT_PUBLIC_SENTRY_DSN ||
  'https://641bfee66038d7523eceecb47a12ed46@o4510259699253248.ingest.us.sentry.io/4510259716882432';

Sentry.init({
  dsn: SENTRY_DSN,
  
  // 環境設定
  environment: process.env.NODE_ENV || 'production',
  release: process.env.NEXT_PUBLIC_APP_VERSION || 'fullsq@1.0.0',
  
  // トレース設定（パフォーマンス監視）
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 1.0 : 1.0, // 本番環境では100%サンプリング
  
  // エラー除外設定
  ignoreErrors: [
    // Prismaの接続エラーは送信する（本番環境では全て送信）
    // 'P1001', // Database connection error
    // 認証エラー（ユーザー操作によるもの）は送信する
    // 'PGRST116', // JWT expired
  ],
  
  // デバッグモード（必要に応じて有効化）
  // デバッグログを有効化する場合は、環境変数 SENTRY_DEBUG=true を設定
  debug: process.env.SENTRY_DEBUG === 'true',
  
  // 初期スコープの設定
  initialScope: {
    tags: {
      component: 'server',
    },
  },
  
  // エラー前処理
  beforeSend(event, _hint) {
    // 開発環境では送信をスキップ（エラーログを減らす）
    if (process.env.NODE_ENV === 'development') {
      // 開発環境では送信しない（nullを返すと送信がスキップされる）
      return null;
    }
    
    // 本番環境では全てのエラーを送信
    return event;
  },
  
  // 開発環境でのトランザクション送信をスキップ
  beforeSendTransaction(event) {
    if (process.env.NODE_ENV === 'development') {
      return null;
    }
    return event;
  },
});

