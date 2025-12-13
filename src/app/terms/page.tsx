

'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { BackButton } from '@/components/ui/back-button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

function TermsContent() {
  const searchParams = useSearchParams();
  const fromRegister = searchParams.get('from') === 'register';
  
  return (
    <div className="min-h-screen bg-background">
      <BackButton href={fromRegister ? '/auth/register' : '/'} />
      <main className="max-w-screen-md mx-auto px-4 py-12 text-foreground">
        <h1 className="text-2xl font-bold mb-6 text-foreground">利用規約</h1>
      <p className="mb-4">
        この利用規約（以下、「本規約」といいます。）は、FullSq（以下、「本サービス」といいます。）の利用に関する条件を定めるものです。
        ユーザーの皆さまには、本規約に同意いただいたうえで、本サービスをご利用いただきます。
      </p>
        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第1条（適用）</h2>
      <p className="mb-4">
        本規約は、ユーザーと運営者との間の本サービスの利用に関わる一切の関係に適用されるものとします。
      </p>
        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第1条の2（利用年齢）</h2>
      <p className="mb-4">
        本サービスは、年齢を問わず、どなたでもご利用いただけます。ただし、18歳未満の方がご利用される場合は、保護者の同意を得た上でご利用ください。本サービスは、FPSゲームのマッチングサービスであり、オンライン上での他ユーザーとのコミュニケーションが発生する可能性があります。
      </p>
        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第2条（禁止事項）</h2>
      <p className="mb-4">
        ユーザーは、以下の行為をしてはなりません：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>法令または公序良俗に違反する行為</li>
        <li>他のユーザーまたは第三者に不利益や損害を与える行為</li>
        <li>本サービスの運営を妨害する行為</li>
      </ul>
        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第3条（本サービスの提供の停止等）</h2>
      <p className="mb-4">
        本サービスは、以下のいずれかに該当する場合、ユーザーに事前に通知することなく本サービスの全部または一部の提供を停止または中断することがあります。
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>システムの保守点検または更新を行う場合</li>
        <li>地震・火災・停電などの不可抗力により提供が困難となった場合</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第4条（関連ポリシー）</h2>
      <p className="mb-4">
        本サービスの利用に関しては、以下のポリシーも適用されます：
      </p>
      <ul className="list-disc list-inside mb-4">
          <li><a href="/privacy-policy" className="text-secondary hover:text-secondary/80 underline">プライバシーポリシー</a>: 個人情報の取り扱いについて</li>
          <li><a href="/cookies" className="text-secondary hover:text-secondary/80 underline">Cookieポリシー</a>: Cookieの使用について</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第5条（サービスの変更・拡張）</h2>
      <p className="mb-4">
        本サービスは、ユーザー体験の向上とサービス運営の持続可能性のため、以下の機能を追加・変更する可能性があります：
      </p>
      <ul className="list-disc list-inside mb-4">
        <li><strong>広告配信</strong>: サービス運営費の一部として、関連性の高い広告を表示</li>
        <li><strong>有料機能</strong>: プレミアム機能や追加サービスの提供</li>
        <li><strong>分析・改善</strong>: 利用状況の分析によるサービス改善</li>
        <li><strong>新機能</strong>: ユーザー要望に基づく新機能の追加</li>
      </ul>
      <p className="mb-4">
        これらの変更を行う際は、事前にお知らせし、適切な同意を取得いたします。また、ユーザーはこれらの機能を無効化するオプションを提供いたします。
      </p>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第5条の2（広告について）</h2>
      <p className="mb-4">
        本サービスでは、サービス運営費の一部として、Google AdSense等の広告配信サービスを使用して広告を表示しています。
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>広告は、ユーザーの興味や過去の閲覧履歴に基づいて配信される場合があります。</li>
        <li>広告の内容は、広告配信事業者が決定するものであり、本サービスは広告の内容について責任を負いません。</li>
        <li>広告のクリックや表示により、広告配信事業者に情報が提供される場合があります。</li>
        <li>ユーザーは、<a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-secondary hover:text-secondary/80 underline">Google広告設定</a>から広告のパーソナライゼーションを無効化することができます。</li>
        <li>広告に関する詳細については、<a href="/privacy-policy" className="text-secondary hover:text-secondary/80 underline">プライバシーポリシー</a>をご確認ください。</li>
      </ul>

        <h2 className="text-xl font-semibold mt-8 mb-2 text-foreground">第6条（お問い合わせ）</h2>
      <p className="mb-4">
        本規約に関するご質問やお問い合わせについては、以下の連絡先までご連絡ください：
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

export default function TermsPage() {
  return (
    <Suspense fallback={<LoadingSpinner text="読み込み中..." fullScreen />}>
      <TermsContent />
    </Suspense>
  );
}