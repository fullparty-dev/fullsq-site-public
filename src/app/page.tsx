'use client';
import { Download, ExternalLink, SquarePlus, Zap, Target, Copy, FlaskConical } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, lazy, Suspense } from "react";

import { isNavigatorStandalone, isStringOrNull } from "@/types/schema";

// 動的インポート：初回表示に不要なコンポーネントを遅延読み込み
const MaintenanceAnnouncement = lazy(() => import("@/components/MaintenanceAnnouncement").then(m => ({ default: m.MaintenanceAnnouncement })));
const LPFooter = lazy(() => import("@/components/LPFooter"));
const ScreenshotCarousel = lazy(() => import("@/components/ScreenshotCarousel"));

// iOS Safari PWA flag typing
declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

export default function Home() {
  const [os, setOs] = useState<"ios" | "android" | "other">("other");
  const [hasMounted, setHasMounted] = useState(false);
  const router = useRouter();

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

  // 初回マウント時の処理を統合（メール変更検出 + PWAリダイレクト）
  useEffect(() => {
    if (!hasMounted) return;
    
    // LPページ以外では実行しない（他のページに遷移した後に実行されないようにする）
    if (window.location.pathname !== '/') return;
    
    const url = new URL(window.location.href);
    const searchParams = url.searchParams;
    const hash = url.hash;
    
    // 1. メール変更の検出とリダイレクト
    const urlToken = searchParams.get('token');
    const urlType = searchParams.get('type');
    
    if (urlType === 'email_change' && urlToken) {
      router.push(`/auth/verify-email-change?token=${urlToken}&type=email_change`);
      return;
    }
    
    if (hash.includes('type=email_change') || hash.includes('email_change') || hash.includes('access_token')) {
      if (hash.includes('access_token')) {
        router.push('/auth/verify-email-change?completed=true');
        return;
      }
      
      const hashToken = hash.match(/[?&]token=([^&]+)/)?.[1];
      if (hashToken) {
        router.push(`/auth/verify-email-change?token=${hashToken}&type=email_change`);
        return;
      }
    }
    
    // 2. PWAスマート起動：最後に開いたゲームの募集に遷移
    try {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (isNavigatorStandalone(window.navigator) && window.navigator.standalone === true);
      if (!isStandalone) return;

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMounted]); // routerを依存配列から削除（pathname check追加により安全）

  return (
    <div
      className="font-sans text-[hsl(var(--theme-foreground))] bg-[var(--primary)] flex flex-col min-h-screen h-screen"
      style={{ margin: 0, padding: 0 }}
    >
      <header className="fixed top-0 left-0 right-0 z-50">
        {/* ベータバナー */}
        <div className="bg-primary text-primary-foreground py-2 px-4">
          <div className="flex items-center justify-center gap-2">
            <FlaskConical className="h-4 w-4" />
            <p className="text-sm font-bold">先行アクセス開始 - ベータテスト中</p>
          </div>
        </div>
        
        <div className="bg-[var(--header-color)]">
          <Suspense fallback={null}>
            <MaintenanceAnnouncement />
          </Suspense>
          {/* メインヘッダー */}
          <div className="flex items-center gap-4 p-4">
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
          </div>
        </div>
      </header>
      <main className="flex flex-col items-center justify-center gap-6 text-center p-8 sm:p-20 flex-1 pt-40 sm:pt-48">
        {/* 1. 補助的な画像 */}
        <div className="mb-6">
          <Image
            src="/og.png"
            alt="FullSq - FPS専用パーティ結成サービス"
            width={400}
            height={200}
            className="rounded-lg shadow-lg max-w-full h-auto"
            priority
          />
        </div>
        
        {/* 2. メインタイトル */}
        <h1 className="text-[hsl(var(--theme-foreground))] font-bold text-xl sm:text-3xl">
          ワンタッチでフルパ成立。<br className="sm:hidden" />IDをすぐに交換し戦場へ!!
        </h1>
        
        {/* 開発者実績 */}
        <div className="bg-primary/10 border border-primary/20 rounded-lg px-4 py-2 inline-block">
          <p className="text-xs sm:text-sm font-semibold text-primary">
            元APEXプレデターが開発 - ゲーマーが本当に欲しい機能だけ
          </p>
        </div>
        
        <p className="text-[hsl(var(--theme-foreground))] text-sm sm:text-base max-w-2xl leading-relaxed">
          <strong>FullSq = フルパを瞬時に結成</strong><br />
          ランク・プレイスタイルが合う仲間を一度に集めて、全員のID交換。<br />
          Discord募集より速く、確実に。今すぐゲームを始めよう。
        </p>
        
        {/* 差別化ポイント */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mt-6 text-left">
          <div className="bg-[hsl(var(--card))] p-4 rounded-lg border border-[hsl(var(--border))]">
            <Zap className="h-6 w-6 mb-2 text-primary" />
            <h3 className="font-bold mb-1 text-[hsl(var(--theme-foreground))]">3分で成立</h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">パーティ作成→参加→ID交換。ワンクリックで完結</p>
          </div>
          <div className="bg-[hsl(var(--card))] p-4 rounded-lg border border-[hsl(var(--border))]">
            <Target className="h-6 w-6 mb-2 text-primary" />
            <h3 className="font-bold mb-1 text-[hsl(var(--theme-foreground))]">ランク帯で絞込</h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">自分に合ったレベルの仲間が見つかる</p>
          </div>
          <div className="bg-[hsl(var(--card))] p-4 rounded-lg border border-[hsl(var(--border))]">
            <Copy className="h-6 w-6 mb-2 text-primary" />
            <h3 className="font-bold mb-1 text-[hsl(var(--theme-foreground))]">一括ID交換</h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">もう1人ずつDMでやり取りしなくていい</p>
          </div>
        </div>
        
        {/* 3. ゲーム選択とWeb版CTA */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3 items-center justify-center">
          {os === "ios" && (
            <a
              href="/how-to-ios"
              className="btn-cta no-underline font-bold py-3 px-6 text-sm rounded-full text-center shadow-lg w-[250px] flex items-center gap-2"
            >
              <SquarePlus className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1 text-center">iOS版をホームに追加</span>
            </a>
          )}
          {os === "android" && (
            <a
              href="/how-to-android"
              className="btn-cta no-underline font-bold py-3 px-6 text-sm rounded-full text-center shadow-lg w-[250px] flex items-center gap-2"
            >
              <Download className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1 text-center">Android版をホームに追加</span>
            </a>
          )}
          <button
            onClick={() => router.push('/search')}
            className="btn-cta no-underline font-bold py-3 px-6 text-sm rounded-full text-center shadow-lg w-[250px] flex items-center gap-2"
          >
            <ExternalLink className="w-5 h-5 flex-shrink-0" />
            <span className="flex-1 text-center">Web版を開く</span>
          </button>
        </div>
        
        {/* 5. スクリーンショットカルーセル（機能説明） */}
        <div className="mt-12 w-full">
          <Suspense fallback={<div className="h-96 flex items-center justify-center"><div className="animate-pulse text-muted-foreground">読み込み中...</div></div>}>
            <ScreenshotCarousel />
          </Suspense>
        </div>
        
        {/* 6. Discord CTA（小さめ、補完的） */}
        <div className="text-center mb-16">
          <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg mb-3">コミュニティに参加</h3>
          <p className="text-[hsl(var(--theme-foreground))] text-xs mb-4">
            開発者と直接つながる<br />
            フィードバックや質問、新機能の要望など<br />
            コミュニティで一緒にサービスを育てませんか？
          </p>
          <a
            href="https://discord.gg/aETGfuBgFy"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cta no-underline font-semibold py-2 px-4 text-xs rounded-full text-center shadow min-w-[180px] hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-3 h-3" />
            Discordコミュニティに参加
          </a>
        </div>
      </main>
      <Suspense fallback={null}>
        <LPFooter />
      </Suspense>
    </div>
  );
}
