import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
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
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#103339" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
