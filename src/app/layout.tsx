import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";
import { GlobalError } from "@/components/ui/global-error";
import { ToastProvider } from "@/components/ui/toast";
import { ConfirmModalProvider } from "@/components/ui/confirm-modal";
// ColorProviderは削除されました
import { Suspense } from "react";
import { ConditionalFooter } from "@/components/ConditionalFooter";
// colors.tsは削除され、globals.cssで一元管理


export const metadata: Metadata = {
  metadataBase: new URL("https://fullsq.gg"),
  title: "FullSq（フルスク）- フルパを当たり前に。FPSで最高のチームメイトを見つけよう",
  description: "FullSqはFPS専用のパーティ結成サービス。ランクやプレイスタイルが合う仲間を瞬時に見つけて、一緒に勝利を目指しましょう。",
  keywords: ["FPS", "パーティ", "マッチング", "チームメイト", "ゲーム", "Valorant", "Apex", "Overwatch"],
  openGraph: {
    title: "FullSq（フルスク）- フルパを当たり前に。FPSで最高のチームメイトを見つけよう",
    description: "FullSqはFPS専用のパーティ結成サービス。ランクやプレイスタイルが合う仲間を瞬時に見つけて、一緒に勝利を目指しましょう。",
    url: "https://fullsq.gg",
    siteName: "FullSq",
    locale: "ja_JP",
    type: "website",
    images: [
      {
        url: "/og.png?v=1.00-beta",
        width: 1200,
        height: 630,
        alt: "FullSq - FPS専用パーティ結成サービス",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FullSq（フルスク）- フルパを当たり前に。FPSで最高のチームメイトを見つけよう",
    description: "FullSqはFPS専用のパーティ結成サービス。ランクやプレイスタイルが合う仲間を瞬時に見つけて、一緒に勝利を目指しましょう。",
    images: ["/og.png?v=1.00-beta"],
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
          <AuthProvider>
            <ToastProvider>
              <ConfirmModalProvider>
                <GlobalError />
                <div className="min-h-screen pb-20">
                  {children}
                </div>
                <Suspense fallback={null}>
                  <ConditionalFooter />
                </Suspense>
              </ConfirmModalProvider>
            </ToastProvider>
          </AuthProvider>
      </body>
    </html>
  );
}
