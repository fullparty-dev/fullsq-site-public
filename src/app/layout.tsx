import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { Analytics } from '@vercel/analytics/react';
import Script from 'next/script';

import "./globals.css";

import AuthProvider from "@/components/AuthProvider";
// GlobalErrorコンポーネントは削除されました
import { ConditionalFooter } from "@/components/ConditionalFooter";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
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
        {/* Material Symbolsフォントは必要に応じて読み込み */}
      </head>
      <body className={inter.className}>
          {/* Sentryスクリプト */}
          <Script
            src="https://browser.sentry-cdn.com/8.40.0/bundle.min.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
          <Script
            id="sentry-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                if (typeof Sentry !== 'undefined') {
                  Sentry.init({
                    dsn: 'https://641bfee66038d7523eceecb47a12ed46@o4510259699253248.ingest.us.sentry.io/4510259716882432',
                    debug: false,
                    tracesSampleRate: 1.0,
                    environment: 'production',
                    release: 'fullsq@1.0.0',
                    enableLogs: true,
                    beforeSend(event) {
                      console.log('Sentry capturing event:', event);
                      console.log('Event level:', event.level);
                      console.log('Event environment:', event.environment);
                      return event;
                    },
                    afterSend(event, sendResult) {
                      console.log('Sentry afterSend:', sendResult);
                    },
                  });
                  console.log('Sentry initialized');
                  
                  // 手動でエラーをキャプチャする関数を追加
                  window.testSentry = function() {
                    console.log('Testing Sentry...');
                    try {
                      throw new Error('手動Sentryテスト');
                    } catch (error) {
                      console.log('Caught error:', error);
                      Sentry.captureException(error);
                      console.log('Error sent to Sentry');
                    }
                  };
                } else {
                  console.error('Sentry not available');
                }
              `,
            }}
          />
          <GoogleAnalytics />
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
