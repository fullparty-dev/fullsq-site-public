'use client';
import Image from "next/image";
import { useEffect, useState } from "react";
// iOS Safari PWA flag typing
declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

import GameSelectCard from "@/components/GameSelectCard";
import LPFooter from "@/components/LPFooter";
import { isNavigatorStandalone, isStringOrNull } from "@/types/schema";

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

  // PWAスマート起動：最後に開いたゲームの募集に遷移（モードも復元）
  useEffect(() => {
    if (!hasMounted) return;
    try {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (isNavigatorStandalone(window.navigator) && window.navigator.standalone === true);
      if (!isStandalone) return; // 通常ブラウザ表示ではLPに留まる

      const raw = localStorage.getItem('game-storage');
      if (!raw) {
        window.location.replace('/home/participating');
        return;
      }
      
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        window.location.replace('/home/participating');
        return;
      }
      
      // 型安全な状態の取得
      const state = parsed && typeof parsed === 'object' && 'state' in parsed 
        ? (parsed as { state: unknown }).state 
        : parsed;
      
      const typedState = state && typeof state === 'object' ? state as Record<string, unknown> : null;
      const game = typedState?.selectedGame && typeof typedState.selectedGame === 'object' 
        ? typedState.selectedGame as Record<string, unknown> 
        : undefined;
      
      const title = game && (
        (typeof game.id === 'string' && game.id) ||
        (typeof game.slug === 'string' && game.slug) ||
        (typeof game.title === 'string' && game.title)
      );
      const mode = typedState?.selectedModeId;
      
      // 型安全なモード値の検証
      if (mode !== undefined && !isStringOrNull(mode)) {
        return;
      }

      if (title) {
        const qs = mode ? `?mode=${encodeURIComponent(mode)}` : '';
        window.location.replace(`/search/${encodeURIComponent(title)}${qs}`);
      } else {
        window.location.replace('/home/participating');
      }
    } catch {
      window.location.replace('/home/participating');
    }
  }, [hasMounted]);

  return (
    <div
      className="font-sans text-white bg-[var(--primary)] flex flex-col min-h-screen h-screen"
      style={{ margin: 0, padding: 0 }}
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
              href="/auth/login"
              className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px]"
            >
              ログイン
            </a>
          </div>
        )}
      </header>
      <main className="flex flex-col items-center justify-center gap-6 text-center pt-24 p-8 sm:p-20 flex-1">
        <p className="text-[var(--text-main)] text-lg">フルパを当たり前に</p>
        <p className="text-[var(--text-main)] text-lg">FPS専用パーティ結成サービス</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <a
            href="/home/participating"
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
        <a
          href="https://discord.gg/aETGfuBgFy"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px]"
        >
          Discordコミュニティに参加
        </a>
        <h2 className="mt-12 mb-4 text-white font-bold text-lg">ゲームを選んでパーティを組もう</h2>
        <GameSelectCard onSelect={() => {}} />
      </main>
      <LPFooter />
    </div>
  );
}
