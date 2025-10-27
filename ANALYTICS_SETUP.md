# Google Analytics 4 設定

## 環境変数の設定

`.env.local` ファイルに以下の環境変数を追加してください：

```bash
# Google Analytics 4 測定ID
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

## GA4プロパティの作成手順

1. [Google Analytics](https://analytics.google.com/) にアクセス
2. 「プロパティを作成」をクリック
3. プロパティ名: `FullSQ`
4. レポートのタイムゾーン: `Asia/Tokyo`
5. 通貨: `日本円 (¥)`
6. 「ビジネス情報」を入力
7. 「データストリーム」で「ウェブ」を選択
8. ウェブサイトのURL: `https://fullsq.gg`
9. ストリーム名: `FullSQ Website`
10. 測定ID（`G-`で始まる）をコピーして環境変数に設定

## 追跡されるイベント

### 自動追跡
- ページビュー
- セッション開始/終了
- ユーザーエンゲージメント

### カスタムイベント
- `sign_up`: ユーザー登録
- `first_login`: 初回ログイン
- `create_party`: パーティ作成
- `join_party`: パーティ参加
- `party_completed`: パーティ完了（フルパ成立）
- `user_evaluation`: ユーザー評価
- `profile_update`: プロフィール更新
- `search`: 検索実行
- `error`: エラー発生

## コンバージョン設定

GA4管理画面で以下のイベントをコンバージョンとして設定：

1. `sign_up` - 新規登録
2. `create_party` - パーティ作成
3. `party_completed` - パーティ完了

## 実装済み機能

- ✅ Google Analytics 4 の基本設定
- ✅ カスタムイベント追跡
- ✅ ユーザープロパティ設定
- ✅ コンバージョン追跡準備
- ✅ TypeScript対応
- ✅ Next.js 15対応

## 使用方法

```typescript
import { analytics } from '@/lib/analytics';

// ユーザー登録を追跡
analytics.trackUserRegistration(userId, 'email');

// パーティ作成を追跡
analytics.trackPartyCreated(userId, 'apex', 'ranked');

// パーティ参加を追跡
analytics.trackPartyJoined(userId, partyId, 'apex');
```

## YouTuber案件での活用

### ベースライン測定
- 現在のアクセス数
- 現在の登録数
- 現在のパーティ作成/参加数

### 案件後の効果測定
- アクセス数増加率
- 新規登録数増加率
- コンバージョン率の変化
- ROI計算（50,000円 ÷ 新規登録数）
