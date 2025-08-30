import type { Metadata } from "next";
// import { Geist } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";
import { GlobalError } from "@/components/ui/global-error";
import { ToastProvider } from "@/components/ui/toast";
import { ConfirmModalProvider } from "@/components/ui/confirm-modal";
import { ColorProvider } from "@/components/ui/color-provider";
import { Suspense } from "react";
import { COLORS } from '@/lib/constants/colors';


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
        <meta name="theme-color" content={COLORS.background.main} />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=health_cross,shield,lists&display=optional" />
      </head>
      <body>
        <ColorProvider>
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
        </ColorProvider>
      </body>
    </html>
  );
}
