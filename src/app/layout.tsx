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
// colors.tsは削除され、globals.cssで一元管理


export const metadata: Metadata = {
  metadataBase: new URL("https://fullsq.gg"),
  title: "FullSq（フルスク）- フルパを当たり前にする世界へ",
  description: "今夜、即席で戦術的に。FPS専用パーティ結成サービス。",
  openGraph: {
    title: "FullSq（フルスク）- フルパを当たり前にする世界へ",
    description: "今夜、即席で戦術的に。FPS専用パーティ結成サービス。",
    url: "https://fullsq.gg",
    siteName: "FullSq",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "FullSqロゴ",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FullSq（フルスク）- フルパを当たり前にする世界へ",
    description: "今夜、即席で戦術的に。FPS専用パーティ結成サービス。",
    images: ["/og.png"],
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
                  <Footer />
                </Suspense>
              </ConfirmModalProvider>
            </ToastProvider>
          </AuthProvider>
      </body>
    </html>
  );
}
