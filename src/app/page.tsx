'use client';
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, SquarePlus } from "lucide-react";
import { MaintenanceAnnouncement } from "@/components/MaintenanceAnnouncement";

// 動的レンダリングを強制
export const dynamic = 'force-dynamic';
// iOS Safari PWA flag typing
declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

// メンテナンス情報の型定義
interface MaintenanceInfo {
  id: string;
  isAnnouncement: boolean;
  isMaintenance: boolean;
  status: string; // "emergency", "scheduled", "active"
  startAt: string | null;
  endAt: string | null;
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

import LPFooter from "@/components/LPFooter";
import ScreenshotCarousel from "@/components/ScreenshotCarousel";
import { isNavigatorStandalone, isStringOrNull } from "@/types/schema";

export default function Home() {
  const [os, setOs] = useState<"ios" | "android" | "other">("other");
  const [hasMounted, setHasMounted] = useState(false);
  const [maintenanceInfo, setMaintenanceInfo] = useState<MaintenanceInfo | null>(null);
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

  // メンテナンス情報を取得
  useEffect(() => {
    const fetchMaintenanceInfo = async () => {
      try {
        const response = await fetch('/api/maintenance');
        const data = await response.json();
        
        if (data.success && data.data) {
          setMaintenanceInfo(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch maintenance info:', error);
      }
    };

    fetchMaintenanceInfo();
  }, []);

  // メール変更の検出とリダイレクト
  useEffect(() => {
    if (!hasMounted) return;
    
    const url = new URL(window.location.href);
    const searchParams = url.searchParams;
    const hash = url.hash;
    
    // デバッグログ
    console.log('LP Email change detection:', {
      search: url.search,
      hash: hash,
      token: searchParams.get('token'),
      type: searchParams.get('type'),
      fullUrl: window.location.href
    });
    
    // URLパラメータからメール変更を検出
    const urlToken = searchParams.get('token');
    const urlType = searchParams.get('type');
    
    if (urlType === 'email_change' && urlToken) {
      console.log('Email change detected in LP URL params, redirecting to email change verification');
      router.push(`/auth/verify-email-change?token=${urlToken}&type=email_change`);
      return;
    }
    
    // フラグメント（#）からメール変更を検出
    if (hash.includes('type=email_change') || hash.includes('email_change') || hash.includes('access_token')) {
      // access_tokenがある場合は、メール変更完了として処理
      if (hash.includes('access_token')) {
        console.log('Email change completed detected in LP hash, redirecting to email change verification');
        router.push('/auth/verify-email-change?completed=true');
        return;
      }
      
      const hashToken = hash.match(/[?&]token=([^&]+)/)?.[1];
      if (hashToken) {
        console.log('Email change detected in LP hash, redirecting to email change verification');
        router.push(`/auth/verify-email-change?token=${hashToken}&type=email_change`);
        return;
      }
    }
  }, [hasMounted, router]);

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

  // メンテナンス告知の表示判定
  const shouldShowMaintenanceAnnouncement = maintenanceInfo?.isAnnouncement && 
    (maintenanceInfo.status === 'emergency' || 
     (maintenanceInfo.startAt && maintenanceInfo.endAt));



  // 日時フォーマット関数
  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleString('ja-JP', {
      timeZone: 'Asia/Tokyo',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div
      className="font-sans text-[hsl(var(--theme-foreground))] bg-[var(--primary)] flex flex-col min-h-screen h-screen"
      style={{ margin: 0, padding: 0 }}
    >
      <header className="fixed top-0 left-0 right-0 bg-[var(--header-color)] z-50">
        <MaintenanceAnnouncement />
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
      </header>
      <main className="flex flex-col items-center justify-center gap-6 text-center p-8 sm:p-20 flex-1 pt-32">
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
        <h1 className="text-[hsl(var(--theme-foreground))] font-bold text-xl sm:text-3xl">フルパを当たり前に。FPSで最高のチームメイトを見つけよう</h1>
        <p className="text-[hsl(var(--theme-foreground))] text-sm sm:text-base max-w-2xl leading-relaxed">
          FullSqはFPS専用のパーティ結成サービス。<br />
          ランクやプレイスタイルが合う仲間を瞬時に見つけて、一緒に勝利を目指しましょう。
        </p>
        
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
          <ScreenshotCarousel />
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
      <LPFooter />
    </div>
  );
}
