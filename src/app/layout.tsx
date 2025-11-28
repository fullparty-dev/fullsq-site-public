import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { Analytics } from '@vercel/analytics/react';

import "./globals.css";

import AuthProvider from "@/components/AuthProvider";
// GlobalErrorコンポーネントは削除されました
import { ConditionalFooter } from "@/components/ConditionalFooter";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { PageTransitionTracker } from "@/components/PageTransitionTracker";
import { ConfirmModalProvider } from "@/components/ui/confirm-modal";
import { ToastProvider } from "@/components/ui/toast";
// ColorProviderは削除されました
// colors.tsは削除され、globals.cssで一元管理


export const metadata: Metadata = {
  metadataBase: new URL("https://fullsq.gg"),
  title: "FullSq - ワンタッチでフルパ成立。IDをすぐに交換し戦場へ!!",
  description: "FPS専用パーティマッチングサービス誕生。ランク・プレイスタイルが合う仲間を一度に集めて全員のID交換。Apex、VALORANT、OW2対応。【βテスト中】",
  keywords: ["FPS", "パーティ", "マッチング", "フルパ", "ID交換", "ゲーム", "Valorant", "Apex", "Overwatch", "ベータ"],
  openGraph: {
    title: "FullSq - ワンタッチでフルパ成立。IDをすぐに交換し戦場へ!!",
    description: "FPS専用パーティマッチングサービス誕生。ランク・プレイスタイルが合う仲間を一度に集めて全員のID交換。Apex、VALORANT、OW2対応。【βテスト中】",
    url: "https://fullsq.gg",
    siteName: "FullSq",
    locale: "ja_JP",
    type: "website",
    images: [
      {
        url: "/og.png?v=2.00-beta",
        width: 1200,
        height: 630,
        alt: "FullSq - FPS専用パーティマッチングサービス",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FullSq - ワンタッチでフルパ成立。IDをすぐに交換し戦場へ!!",
    description: "FPS専用パーティマッチングサービス誕生。ランク・プレイスタイルが合う仲間を一度に集めて全員のID交換。Apex、VALORANT、OW2対応。【βテスト中】",
    images: ["/og.png?v=2.00-beta"],
  },
};

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="hsl(var(--browser-theme))" />
        {/* Google AdSense 所有権確認用メタタグ */}
        <meta name="google-adsense-account" content="ca-pub-5405537763742241" />
        {/* Material Symbolsフォントは必要に応じて読み込み */}
        {/* 構造化データ（JSON-LD） */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'FullSq',
              url: 'https://fullsq.gg',
              logo: 'https://fullsq.gg/fullsq-logo.svg',
              description: 'FPS専用パーティマッチングサービス。ランク・プレイスタイルが合う仲間を一度に集めて全員のID交換。',
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: 'FullSq',
              applicationCategory: 'GameApplication',
              operatingSystem: 'Web',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'JPY',
              },
              description: 'FPS専用パーティマッチングサービス。Apex、VALORANT、Overwatch 2などのランク・プレイスタイルが合う仲間を一度に集めて全員のID交換。',
              url: 'https://fullsq.gg',
              screenshot: 'https://fullsq.gg/screenshot-pc.png',
              featureList: [
                'パーティマッチング',
                'ランク別検索',
                'プレイスタイル別検索',
                'ID交換',
                'ソロマッチング（SoloSq）',
              ],
            }),
          }}
        />
      </head>
      <body className={inter.className}>
          {/* Sentryは@sentry/nextjsで自動的に初期化されます */}
          <GoogleAnalytics />
          <PageTransitionTracker />
          <AuthProvider>
            <ToastProvider>
              <ConfirmModalProvider>
                {/* GlobalErrorコンポーネントは削除されました */}
                <div className="min-h-screen pb-20">
                  {children}
                </div>
                <Suspense fallback={null}>
                  <ConditionalFooter />
                </Suspense>
              </ConfirmModalProvider>
            </ToastProvider>
          </AuthProvider>
          <Analytics />
      </body>
    </html>
  );
}
