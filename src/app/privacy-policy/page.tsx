'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function PrivacyPolicyContent() {
  const searchParams = useSearchParams();
  const fromRegister = searchParams.get('from') === 'register';
  
  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-screen-md mx-auto px-4 py-12 text-foreground">
        {/* 戻るリンク */}
        <div className="mb-6">
          <Link 
            href={fromRegister ? '/auth/register' : '/'} 
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {fromRegister ? '登録画面に戻る' : 'トップページに戻る'}
          </Link>
        </div>
        <h1 className="text-2xl font-bold mb-6 text-foreground">プライバシーポリシー</h1>
      <p className="mb-4">
        本プライバシーポリシーは、FullSq（以下、「本サービス」といいます。）における個人情報の取り扱いについて定めるものです。
        ユーザーの皆さまの個人情報保護の重要性を認識し、適切に取り扱います。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">1. 収集する個人情報</h2>
      <p className="mb-4">
        本サービスでは、以下の個人情報を収集いたします：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>メールアドレス（アカウント作成・認証用）</li>
        <li>ユーザー名・表示ID（サービス内での識別用）</li>
        <li>プロフィール情報（アバター、自己紹介等）</li>
        <li>ゲーム関連情報（ゲームID、ランク等）</li>
        <li>利用履歴（パーティ参加履歴、メッセージ等）</li>
        <li>デバイス情報（IPアドレス、ブラウザ情報等）</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">2. 利用目的</h2>
      <p className="mb-4">
        収集した個人情報は、以下の目的で利用いたします：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>本サービスの提供・運営</li>
        <li>ユーザー認証・セキュリティ確保</li>
        <li>カスタマーサポート</li>
        <li>サービス改善・新機能開発</li>
        <li>不正利用の防止</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">3. 第三者提供</h2>
      <p className="mb-4">
        本サービスでは、以下の場合を除き、個人情報を第三者に提供いたしません：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>ユーザーの事前の同意がある場合</li>
        <li>法令に基づく場合</li>
        <li>人の生命・身体・財産の保護のために必要な場合</li>
        <li>公衆衛生の向上または児童の健全な育成の推進のために特に必要な場合</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">4. 個人情報の管理</h2>
      <p className="mb-4">
        本サービスでは、個人情報の正確性及び安全性を確保するために、セキュリティ対策を実施し、個人情報の漏洩、滅失またはき損の防止その他の個人情報の適切な管理を行います。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">5. ユーザーの権利</h2>
      <p className="mb-4">
        ユーザーは、以下の権利を有します：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>個人情報の開示・訂正・削除の請求</li>
        <li>利用停止・消去の請求</li>
        <li>同意の撤回</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">6. データ処理・分析</h2>
      <p className="mb-4">
        本サービスでは、サービス提供と改善のため、以下のデータ処理を行います。
      </p>

        <h3 className="text-lg font-semibold mt-6 mb-2 text-foreground">6.1 ファイルアップロード・ストレージ</h3>
      <p className="mb-4">
        本サービスでは、以下のファイルのアップロードと保存を行います：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>プロフィール画像</strong>: アバター、バナー画像（任意）</li>
        <li><strong>動画クリップ</strong>: ゲームプレイ動画（任意）</li>
        <li><strong>保存場所</strong>: Supabase Storage（クラウドストレージ）</li>
        <li><strong>処理内容</strong>: 画像圧縮、形式変換、セキュリティチェック</li>
      </ul>

        <h3 className="text-lg font-semibold mt-6 mb-2 text-foreground">6.2 ローカルストレージ使用</h3>
      <p className="mb-4">
        本サービスでは、ブラウザのローカルストレージを使用して以下の情報を保存します：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>ゲーム設定</strong>: ゲーム選択、フィルター設定</li>
        <li><strong>検索履歴</strong>: 最近の検索パス</li>
        <li><strong>認証情報</strong>: ログイン状態、セッション情報</li>
        <li><strong>一時データ</strong>: フォーム入力中の一時保存</li>
      </ul>

        <h3 className="text-lg font-semibold mt-6 mb-2 text-foreground">6.3 データ分析・学習</h3>
      <p className="mb-4">
        サービス改善のため、以下の分析を行います：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>利用統計</strong>: パーティ参加履歴、ゲーム利用状況</li>
        <li><strong>マッチング改善</strong>: ユーザー行動パターンの分析</li>
        <li><strong>サービス最適化</strong>: 機能利用状況の分析</li>
        <li><strong>セキュリティ</strong>: 不正利用の検出・防止</li>
      </ul>

        <h3 className="text-lg font-semibold mt-6 mb-2 text-foreground">6.4 データ処理の同意</h3>
      <p className="mb-4">
        本サービスの利用により、上記のデータ処理に同意したものとみなされます。データの削除や処理の停止を希望される場合は、お問い合わせください。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">7. 広告・分析ツールの導入について</h2>
      <p className="mb-4">
        本サービスでは、将来的に以下の機能を導入する可能性があります：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>広告配信</strong>: サービス運営費の一部として、関連性の高い広告を表示する可能性があります</li>
        <li><strong>分析ツール</strong>: サービス改善のため、Google Analytics等の分析ツールを導入する可能性があります</li>
        <li><strong>パーソナライゼーション</strong>: ユーザー体験向上のため、個人化されたコンテンツや推奨を提供する可能性があります</li>
      </ul>
      <p className="mb-4">
        これらの機能を導入する際は、事前にお知らせし、適切な同意を取得いたします。また、ユーザーはこれらの機能を無効化するオプションを提供いたします。
      </p>

        <p className="text-sm text-muted-foreground mt-10">最終更新日：2025年8月17日</p>
      </main>
    </div>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PrivacyPolicyContent />
    </Suspense>
  );
}
