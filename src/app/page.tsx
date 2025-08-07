'use client';
import Image from "next/image";
import { useEffect, useState } from "react";
import GameSelectCard from "@/components/GameSelectCard";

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
      <main className="flex flex-col items-center justify-center flex-grow gap-6 text-center pt-24 sm:pt-0">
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
        <h2 className="mt-12 mb-4 text-white font-bold text-lg">ゲームを選んでパーティを組もう</h2>
        <GameSelectCard onSelect={(id) => console.log("Selected game:", id)} />
      </main>
    </div>
  );
}
