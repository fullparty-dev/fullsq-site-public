'use client';
import Image from "next/image";
import { useEffect, useState } from "react";

export default function Home() {
  const [os, setOs] = useState<"ios" | "android" | "other">("other");
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent;
      if (/iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document)) {
        setOs("ios");
      } else if (/Android/.test(ua)) {
        setOs("android");
      }
    }
  }, []);

  return (
    <div
      className="font-sans text-white bg-[var(--primary)] flex flex-col min-h-screen p-8 pb-20 gap-16 sm:p-20"
    >
      <header className="fixed top-0 left-0 right-0 flex items-center gap-4 p-4 bg-[var(--header-color)] z-50">
        <Image
          src="/icon.svg"
          alt="FullSq icon"
          width={40}
          height={40}
        />
        <Image
          src="/fullsq-logo.svg"
          alt="FullSq logo"
          width={120}
          height={48}
          priority
          style={{ height: "auto" }}
        />
        {hasMounted && (
          <div className="flex flex-col sm:flex-row gap-2 ml-auto">
            <a
              href="/home"
              className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px]"
            >
              Web版で使う
            </a>
            {os === "ios" && (
              <a
                href="/how-to-ios"
                className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px]"
              >
                iOS版で使う
              </a>
            )}
            {os === "android" && (
              <a
                href="/how-to-android"
                className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px]"
              >
                Android版で使う
              </a>
            )}
          </div>
        )}
      </header>
      <main className="flex flex-col gap-[16px] row-start-2 items-center sm:items-start pt-[64px] pb-[96px]">
        <p className="text-[var(--text-main)] text-lg">フルパを当たり前に</p>
        <p className="text-[var(--text-main)] text-lg">FPS専用パーティ結成サービス</p>
        <a
          href="https://discord.gg/aETGfuBgFy"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px]"
        >
          Discordコミュニティに参加
        </a>
      </main>
      <footer className="fixed bottom-0 left-0 right-0 w-full bg-[var(--footer-color)] text-xs text-white px-6 py-4 flex flex-col gap-2 items-start sm:flex-row sm:items-center sm:justify-between z-40">
        <div className="flex flex-col gap-1">
          <a href="https://x.com/FullSq_X" target="_blank" rel="noopener noreferrer" className="hover:underline">
            X（@FullSq_X）
          </a>
          <a href="/terms" className="hover:underline">利用規約</a>
          <span>開発者：たすく</span>
        </div>
        <div>
          <span className="opacity-70">🌐 言語: 日本語</span>
        </div>
      </footer>
    </div>
  );
}
