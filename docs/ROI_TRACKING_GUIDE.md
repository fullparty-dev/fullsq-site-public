# 費用対効果（ROI）比較ガイド

## 📊 概要

ユーザー獲得チャネルごとの費用対効果を比較するための方法を説明します。

---

## 🔧 実装方法

### 1. 分析スクリプトの実行

```bash
npm run analyze:roi
```

このスクリプトで以下を分析します：
- チャネル別のユーザー獲得数
- アクティブユーザー数
- リテンション率
- コスト（設定が必要）
- ROI（Return on Investment）

### 2. コスト設定の編集

`scripts/analyze-acquisition-roi.ts` の `CHANNEL_COSTS` を編集してください：

```typescript
const CHANNEL_COSTS: Record<string, { monthly: number; perUser?: number }> = {
  'referral': { monthly: 0 }, // 無料
  'youtuber': { monthly: 0, perUser: 200 }, // 1ユーザーあたり200円
  'discord': { monthly: 0 }, // 無料（時間コストは手動計算）
  'twitter': { monthly: 0 }, // 無料
  // ...
};
```

### 3. ユーザー価値の設定

`USER_LIFETIME_VALUE` を実際の値に置き換えてください（現在: 100円）

---

## 📈 比較指標

### 基本指標

1. **新規ユーザー数**: 期間内の新規登録数
2. **アクティブユーザー数**: 7日間・30日間のアクティブユーザー
3. **リテンション率**: 1日後・7日後のリテンション
4. **パーティ作成率**: ユーザーの中でパーティを作成した割合

### 費用指標

1. **総コスト**: チャネル全体のコスト
2. **ユーザー単価**: 1ユーザー獲得にかかるコスト
3. **アクティブ単価**: 1アクティブユーザー獲得にかかるコスト

### 効果指標

1. **ROI**: `(価値 - コスト) / コスト * 100`
   - プラス = 利益
   - マイナス = 損失

---

## 🎯 トラッキング強化（推奨）

### 現状の問題

現在は「リファラル」と「その他」の2チャネルしか区別できません。

### 改善案: UTMパラメータの実装

#### Step 1: スキーマにフィールドを追加

```prisma
model User {
  // ... 既存フィールド
  acquisitionChannel  String?  // 'referral', 'youtuber', 'discord', 'twitter', etc.
  acquisitionSource   String?  // UTM source
  acquisitionMedium   String?  // UTM medium
  acquisitionCampaign String?  // UTM campaign
  referrerUrl         String?  // リファラーURL
}
```

#### Step 2: 登録時にUTMパラメータを保存

登録フォームでUTMパラメータを取得し、ユーザー作成時に保存

#### Step 3: チャネル別リンクの生成

各チャネル用のURLを生成：

```
# Discord
https://fullsq.gg?utm_source=discord&utm_medium=community&utm_campaign=apex_recruitment

# Twitter
https://fullsq.gg?utm_source=twitter&utm_medium=social&utm_campaign=nov_2024

# YouTuber案件
https://fullsq.gg?utm_source=youtuber&utm_medium=video&utm_campaign=channel_name_2024
```

---

## 📊 手動でのコスト計測

UTMトラッキングが実装されるまでの間、手動で計測できます：

### 1. コストの記録

| チャネル | 期間 | コスト | 獲得数 | メモ |
|---------|------|--------|--------|------|
| YouTuber案件 | 2024/11 | 50,000円 | 100人 | チャンネル名: XXX |
| Discord | 2024/11 | 0円 | 30人 | 時間: 10時間 |
| Twitter | 2024/11 | 0円 | 20人 | 時間: 5時間 |

### 2. 時間コストの計算

時間コストを考慮する場合：

```
時間コスト = 時間 × 時給（例: 3,000円/時間）

例: Discordに10時間 = 30,000円
```

### 3. スクリプトに反映

計測したコストを `CHANNEL_COSTS` に反映

---

## 🔄 定期分析のスケジュール

### 週次
- 新規ユーザー数の確認
- コストの記録

### 月次
- ROI分析スクリプトの実行
- チャネル別の比較
- 次の施策の決定

---

## 💡 判断基準

### ROIが高いチャネル
- ✅ 継続的に投資
- ✅ スケールアップを検討

### ROIが低いチャネル
- ⚠️ 改善施策を検討
- ⚠️ コスト削減を検討
- ❌ 投資を停止

### ROIが中程度のチャネル
- 📊 データをさらに収集
- 📊 他の指標（リテンション率など）も考慮

---

## 📝 チェックリスト

- [ ] 分析スクリプトを実行
- [ ] コスト設定を編集
- [ ] ユーザー価値を設定
- [ ] 結果を記録
- [ ] 次の施策を決定
- [ ] UTMトラッキングの実装を検討

---

## 🚀 次のステップ

1. **今すぐ**: 分析スクリプトを実行して現状を把握
2. **今週中**: コストを記録してスクリプトに反映
3. **来週**: UTMトラッキングの実装を検討
4. **継続的**: 月次で分析・比較・改善


