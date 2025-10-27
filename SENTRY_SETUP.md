# Sentry設定ガイド

## 1. Sentryアカウント作成
1. https://sentry.io にアクセス
2. アカウント作成（無料プランでOK）
3. プロジェクト作成: "FullSQ Website"

## 2. DSN取得
1. プロジェクト設定 → Client Keys (DSN)
2. DSNをコピー
3. `.env.local` に設定:
   ```
   NEXT_PUBLIC_SENTRY_DSN=your_dsn_here
   SENTRY_DSN=your_dsn_here
   ```

## 3. Auth Token設定（ソースマップ用）
1. Settings → Auth Tokens
2. "Create New Token" をクリック
3. スコープ: `project:releases`
4. `.env.local` に設定:
   ```
   SENTRY_AUTH_TOKEN=your_token_here
   ```

## 4. 組織・プロジェクト名設定
`next.config.ts` の以下を更新:
```typescript
org: "your-org-name",
project: "your-project-name",
```

## 5. 通知設定（オプション）
1. Settings → Integrations
2. Slack連携を設定
3. エラー発生時の通知を有効化

## 6. テスト
1. 開発サーバー起動: `npm run dev`
2. 意図的にエラーを発生させてテスト
3. Sentryダッシュボードでエラーを確認

## 監視対象
- JavaScriptエラー（フロントエンド）
- APIエラー（バックエンド）
- パフォーマンス問題
- ユーザーセッション記録
