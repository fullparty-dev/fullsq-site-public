'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { BackButton } from '@/components/ui/back-button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

function CookiesContent() {
  const searchParams = useSearchParams();
  const fromRegister = searchParams.get('from') === 'register';
  
  return (
    <div className="min-h-screen bg-background">
      <BackButton href={fromRegister ? '/auth/register' : '/'} />
      <main className="max-w-screen-md mx-auto px-4 py-12 text-foreground">
        <h1 className="text-2xl font-bold mb-6 text-foreground">Cookieポリシー</h1>
      <p className="mb-4">
        本Cookieポリシーは、FullSq（以下、「本サービス」といいます。）におけるCookie（クッキー）の使用について定めるものです。
        本サービスでは、ユーザーエクスペリエンスの向上とセキュリティ確保のため、Cookieを使用しています。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">1. Cookieとは</h2>
      <p className="mb-4">
        Cookieは、お客様のデバイスに保存される小さなテキストファイルです。これにより、ウェブサイトがお客様のデバイスを識別し、より良いサービスを提供することができます。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">2. 使用するCookieの種類</h2>
      <p className="mb-4">
        本サービスでは、以下のCookieを使用しています：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>必須Cookie</strong>: セキュリティ確保のため、CSRFトークンを保存します。このCookieは本サービスの正常な動作に必要です。</li>
        <li><strong>セッションCookie</strong>: ログイン状態の管理に使用します。</li>
        <li><strong>分析Cookie</strong>: Google Analytics等による利用状況分析のため。サービス改善に役立てています。</li>
        <li><strong>広告配信Cookie</strong>: Google AdSense等による広告配信のため。関連性の高い広告を表示するために使用します。</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">3. Cookieの設定</h2>
      <p className="mb-4">
        本サービスで使用するCookieの設定は以下の通りです：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>有効期限</strong>: 24時間（CSRFトークン）</li>
        <li><strong>セキュリティ</strong>: HTTPS通信でのみ送信</li>
        <li><strong>SameSite</strong>: Strict（クロスサイトリクエストを制限）</li>
        <li><strong>用途</strong>: セキュリティ保護、セッション管理</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">4. Cookieの管理</h2>
      <p className="mb-4">
        お客様は、ブラウザの設定によりCookieの使用を制限または無効化することができます。ただし、その場合、本サービスの一部機能が正常に動作しない可能性があります。
      </p>

        <h3 className="text-lg font-semibold mt-6 mb-2 text-foreground">4.1 ブラウザ別の設定方法</h3>
      <p className="mb-4">
        主要なブラウザでのCookie設定方法：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>Chrome</strong>: 設定 → プライバシーとセキュリティ → Cookieとその他のサイトデータ</li>
        <li><strong>Safari</strong>: 環境設定 → プライバシー → Cookieとウェブサイトデータ</li>
        <li><strong>Firefox</strong>: オプション → プライバシーとセキュリティ → Cookieとサイトデータ</li>
        <li><strong>Edge</strong>: 設定 → Cookieとサイトのアクセス許可</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">5. 第三者Cookie</h2>
      <p className="mb-4">
        本サービスでは、以下の第三者Cookieを使用しています：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>Google Analytics Cookie</strong>: サービス改善のため、利用状況を分析するために使用しています。Google Analyticsのプライバシーポリシーについては、<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-secondary hover:text-secondary/80 underline">Googleのプライバシーポリシー</a>をご確認ください。</li>
        <li><strong>Google AdSense Cookie</strong>: 関連性の高い広告を表示するために使用しています。Google AdSenseのプライバシーポリシーについては、<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-secondary hover:text-secondary/80 underline">Googleのプライバシーポリシー</a>をご確認ください。</li>
      </ul>
      <p className="mb-4">
        これらの第三者Cookieは、サービス運営費の一部として広告を配信し、サービス改善のために使用されます。ユーザーは、ブラウザの設定によりこれらのCookieを無効化することができます。また、<a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-secondary hover:text-secondary/80 underline">Google広告設定</a>から広告のパーソナライゼーションを無効化することもできます。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">6. Cookie使用の同意</h2>
      <p className="mb-4">
        本サービスの利用により、上記のCookie使用に同意したものとみなされます。Cookieの使用を制限したい場合は、ブラウザの設定をご確認ください。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">7. お問い合わせ</h2>
      <p className="mb-4">
        Cookieの使用についてご質問やご要望がございましたら、以下の連絡先までご連絡ください：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>メールアドレス</strong>: <a href="mailto:fullparty.dev@gmail.com" className="text-secondary hover:text-secondary/80 underline">fullparty.dev@gmail.com</a></li>
        <li><strong>お問い合わせページ</strong>: <a href="/support" className="text-secondary hover:text-secondary/80 underline">/support</a></li>
      </ul>

        <p className="text-sm text-muted-foreground mt-10">最終更新日：2025年12月13日</p>
      </main>
    </div>
  );
}

export default function CookiesPage() {
  return (
    <Suspense fallback={<LoadingSpinner text="読み込み中..." fullScreen />}>
      <CookiesContent />
    </Suspense>
  );
}
