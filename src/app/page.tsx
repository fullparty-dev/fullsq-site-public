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
      className="font-sans bg-[var(--primary)] grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20"
    >
      <main className="flex flex-col gap-[16px] row-start-2 items-center sm:items-start">
        <div className="flex flex-row items-center gap-4 mb-4">
          <Image
            src="/icon.svg"
            alt="FullSq icon"
            width={90}
            height={90}
          />
          <Image
            src="/fullsq-logo.svg"
            alt="FullSq logo"
            width={200}
            height={80}
            priority
            style={{ height: "auto" }}
          />
        </div>
        <p className="text-[var(--text-main)] text-lg">フルパを当たり前に</p>
        <p className="text-[var(--text-main)] text-lg">FPS専用パーティ結成サービス</p>
        {hasMounted && (
          <div className="flex flex-col gap-4 w-full max-w-xs text-center mt-8">
            <a
              href="/app"
              className="btn-cta block w-full no-underline font-semibold py-3 px-6 rounded-full text-center shadow"
            >
              Web版で使う
            </a>
            {os === "ios" && (
              <a
                href="/how-to-ios"
                className="btn-cta block w-full no-underline font-semibold py-3 px-6 rounded-full text-center shadow"
              >
                iOS版をダウンロード
              </a>
            )}
            {os === "android" && (
              <a
                href="/how-to-android"
                className="btn-cta block w-full no-underline font-semibold py-3 px-6 rounded-full text-center shadow"
              >
                Android版をダウンロード
              </a>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
