# FullSQ Site

## プロジェクト概要

FullSQは、ゲームプレイヤー同士をつなぐマッチングプラットフォームです。Next.js、Prisma、Supabaseを使用して構築されています。

## 開発環境セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバーの起動
npm run dev

# 本番ビルド
npm run build
npm start
```

## プロジェクトのチェック機能

このプロジェクトには、コード品質とデータベースの整合性を保つための様々なチェック機能が含まれています。

### コード品質チェック

```bash
# すべてのチェックを実行
npm run check:all

# 個別のチェック
npm run lint              # ESLintによるコード品質チェック
npm run check:types       # TypeScript型チェック
npm run check:security    # セキュリティ脆弱性チェック
```

### データベース管理

```bash
# マスターデータのシード
npm run seed:master       # マスターデータの初期化

# データベースバックアップ
npm run backup:db         # データベースのバックアップ作成
npm run validate:backup   # バックアップファイルの検証

# データ正規化
npm run normalize:case    # データベースの文字ケース正規化
```

### プロジェクト構造

#### 主要機能
- **認証システム**: ユーザー登録、ログイン、パスワードリセット
- **プロフィール管理**: ゲームプロフィール、表示ID設定
- **パーティマッチング**: ゲームパーティの作成・参加・評価
- **通知システム**: リアルタイム通知機能
- **管理者機能**: ユーザー管理、パーティ管理、ログ確認
- **DM機能**: ユーザー間のメッセージング

#### 技術スタック
- **フロントエンド**: Next.js 15, React 19, TypeScript
- **UIライブラリ**: Radix UI, Tailwind CSS
- **データベース**: PostgreSQL (Supabase)
- **ORM**: Prisma
- **認証**: Supabase Auth
- **状態管理**: Zustand
- **PWA**: Next PWA

### チェック機能の詳細

#### 1. コード品質チェック
- ESLintによるコード品質チェック
- TypeScript型チェック
- セキュリティ脆弱性チェック

#### 2. データベース管理
- マスターデータのシード機能
- データベースバックアップ機能
- バックアップファイルの検証機能
- データの文字ケース正規化機能

### 開発時の推奨ワークフロー

1. **定期的なチェック**: `npm run check:all`を定期的に実行
2. **コミット前チェック**: コード変更前に品質チェックを実行
3. **データベースバックアップ**: 重要な変更前に`npm run backup:db`でバックアップを作成
4. **マスターデータ管理**: 新しいゲームやデバイスを追加する際は`npm run seed:master`を使用

### 環境設定

#### 必要な環境変数
```bash
# Supabase設定
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# データベース
DATABASE_URL=your_database_url

# その他
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=your_app_url
```

### 注意事項

- データベースバックアップは定期的に作成し、`npm run validate:backup`で検証してください
- セキュリティチェックで脆弱性が見つかった場合は、すぐに対応してください
- 本番環境でのデータ操作は十分注意してください
- 管理者機能は適切な権限を持つユーザーのみがアクセスできるよう設定されています
