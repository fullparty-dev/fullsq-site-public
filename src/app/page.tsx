'use client';
import { ExternalLink, FlaskConical, ChevronLeft, ChevronRight, Gamepad2, Paperclip, ShieldUser, ClipboardClock, UserCheck, Users, CheckCheck, MessageCircle } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef, lazy, Suspense } from "react";

import { isNavigatorStandalone, isStringOrNull } from "@/types/schema";
import { SoloSqIcon } from "@/components/ui/solosq-icon";
import { analytics } from "@/lib/analytics";
import { useGameMasterData } from "@/hooks/useGameMasterData";

// 動的インポート：初回表示に不要なコンポーネントを遅延読み込み
const MaintenanceAnnouncement = lazy(() => import("@/components/MaintenanceAnnouncement").then(m => ({ default: m.MaintenanceAnnouncement })));
const LPFooter = lazy(() => import("@/components/LPFooter"));

// iOS Safari PWA flag typing
declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

export default function Home() {
  const [hasMounted, setHasMounted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const router = useRouter();
  const { data: gameMasterData } = useGameMasterData();
  
  // スワイプ用のref
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  
  // 自動カルーセル用のref
  const autoCarouselInterval = useRef<NodeJS.Timeout | null>(null);
  
  // スクロール深度追跡用のref
  const scrollDepthTracked = useRef<Set<25 | 50 | 75 | 100>>(new Set());

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // スクロール深度の追跡
  useEffect(() => {
    if (!hasMounted) return;

    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      
      const scrollPercentage = Math.round((scrollTop / (documentHeight - windowHeight)) * 100);
      
      // 25%, 50%, 75%, 100%の閾値をチェック
      const thresholds: (25 | 50 | 75 | 100)[] = [25, 50, 75, 100];
      
      thresholds.forEach((threshold) => {
        if (scrollPercentage >= threshold && !scrollDepthTracked.current.has(threshold)) {
          scrollDepthTracked.current.add(threshold);
          analytics.trackScrollDepth(threshold);
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // 初回チェック（既にスクロールされている場合）
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [hasMounted]);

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
    // routerはこのuseEffect内で使用されていないため、依存配列に含めない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMounted]);

  // 5秒ごとに自動でカルーセルを流す
  useEffect(() => {
    // タイマーをクリア
    if (autoCarouselInterval.current) {
      clearInterval(autoCarouselInterval.current);
    }

    // 5秒ごとに次のステップに進む
    autoCarouselInterval.current = setInterval(() => {
      setCurrentStep((prev) => (prev === 2 ? 0 : prev + 1));
    }, 5000);

    // クリーンアップ
    return () => {
      if (autoCarouselInterval.current) {
        clearInterval(autoCarouselInterval.current);
      }
    };
  }, []); // 初回マウント時のみ実行

  // 手動操作時にタイマーをリセット
  const handleStepChange = (newStep: number, source: 'button' | 'swipe' = 'button') => {
    setCurrentStep(newStep);
    
    // スワイプ操作の場合はイベント追跡
    if (source === 'swipe') {
      const direction = newStep > currentStep || (newStep === 0 && currentStep === 2) ? 'left' : 'right';
      analytics.trackCarouselSwipe(direction, newStep, 3);
    }
    
    // タイマーをリセット
    if (autoCarouselInterval.current) {
      clearInterval(autoCarouselInterval.current);
    }
    // 新しいタイマーを開始
    autoCarouselInterval.current = setInterval(() => {
      setCurrentStep((prev) => (prev === 2 ? 0 : prev + 1));
    }, 5000);
  };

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
          <div className="flex flex-col gap-2 ml-auto">
            <a
              href="/auth/login"
              className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px] border border-amber-400/80"
            >
              ログイン/新規登録
            </a>
            <button
              onClick={() => router.push('/search')}
              className="btn-cta no-underline font-semibold py-1.5 px-3 text-xs rounded-full text-center shadow min-w-[160px] border border-amber-400/80"
            >
              今すぐ見る
            </button>
          </div>
          </div>
        </div>
      </header>
      <main className="flex flex-col items-center justify-center gap-6 text-center px-4 py-8 sm:p-20 flex-1 pt-40 sm:pt-48">
        {/* 1. 補助的な画像 */}
        <div className="mb-6 w-full flex justify-center">
          <div className="w-full max-w-[280px] sm:max-w-[360px] lg:max-w-[460px] xl:max-w-[520px]">
            <Image
              src="/og.png"
              alt="FullSq - FPS専用パーティ結成サービス"
              width={400}
              height={200}
              className="rounded-lg shadow-lg w-full h-auto"
              priority
            />
          </div>
        </div>
        
        {/* 2. メインタイトル */}
        <h1 className="text-[hsl(var(--theme-foreground))] font-bold text-xl sm:text-3xl">
          ワンタッチでフルパ成立。<br className="sm:hidden" />IDをすぐに交換し戦場へ!!
        </h1>
        
        <div className="text-[hsl(var(--theme-foreground))] max-w-2xl leading-relaxed">
          <p className="text-[10px] sm:text-sm md:text-base">
            <strong>FullSq（フルスク）= フルパを瞬時に結成</strong>
          </p>
          <p className="text-[10px] sm:text-sm md:text-base">
            ランク・プレイスタイルが合う仲間を一度に集めてのID交換
          </p>
          <p className="text-[10px] sm:text-sm md:text-base">
          掲示板募集より速く、確実に。今すぐゲームを始めよう !!
        </p>
        </div>
        
        {/* βテスター・招待インセンティブ */}
        <div className="mt-8 text-[hsl(var(--theme-foreground))] text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed bg-black/30 sm:bg-black/20 rounded-lg border border-amber-400/70 px-3 py-2 space-y-1">
          <p className="font-semibold">
            友達を紹介して、βテスター特典を受け取りましょう!
          </p>
          <p>
            今なら<strong>紹介1人</strong>＋<strong>ゴールデンタイム初投稿</strong>
            <br />
            （金・土の20:00-24:00 startの投稿）で
            <br />
            <span className="font-semibold text-amber-300">プレミアム機能が永年無料</span>
            と
            <span className="font-semibold text-amber-300"> βテスタータグ</span>
            をプレゼント!!
          </p>
          <div className="flex items-center justify-center pt-1">
            <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-amber-900/60 px-3 py-1 text-[11px] text-amber-200 backdrop-blur-[2px]">
              <FlaskConical className="h-3 w-3 text-amber-300" />
              <span className="font-medium tracking-wide">βテスター</span>
            </div>
          </div>
        </div>
        
        {/* 3ステップの流れ */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4 overflow-hidden">
            <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
              <CheckCheck className="w-5 h-5 sm:w-6 sm:h-6" />
              簡単3ステップ
            </h3>
            
            {/* ステップインジケーター */}
            <div className="flex items-center justify-center gap-1.5 sm:gap-4 w-full scale-95 sm:scale-100">
              {[
                { label: 'ゲームを選択', text: 'ゲームを選択' },
                { label: '投稿or参加', text: '投稿or参加' },
                { label: 'ID交換', text: 'ID交換' }
              ].map((step, index) => (
                <div key={step.label} className="flex items-center gap-1.5 sm:gap-4">
                  <div className="flex flex-col items-center gap-2">
                    <button
                      onClick={() => handleStepChange(index)}
                      className={`rounded-lg w-[88px] sm:w-36 h-10 sm:h-[52px] flex items-center justify-center transition-all cursor-pointer hover:opacity-80 ${
                        currentStep === index
                          ? 'bg-secondary sm:scale-110'
                          : 'bg-[hsl(var(--theme-card))]/30 opacity-50'
                      }`}
                    >
                      <p 
                        className={`text-[11px] sm:text-[13px] text-center whitespace-nowrap ${
                          currentStep === index
                            ? 'text-secondary-foreground'
                            : 'text-[hsl(var(--theme-foreground))]/50'
                        }`}
                      >
                        {step.text}
                      </p>
                    </button>
                  </div>
                  {index < 2 && (
                    <div className={`text-sm sm:text-lg transition-all flex-shrink-0 ${
                      currentStep === index
                        ? 'text-[hsl(var(--theme-foreground))]'
                        : 'text-[hsl(var(--theme-foreground))]/30'
                    }`}>→</div>
                  )}
                </div>
              ))}
            </div>
            
            {/* メイン画像表示エリア */}
            <div 
              className="relative rounded-lg flex items-center justify-center w-full aspect-[3/2] mx-auto mt-4 touch-pan-y"
              onTouchStart={(e) => {
                if (e.touches[0]) {
                  touchStartX.current = e.touches[0].clientX;
                }
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) {
                  touchEndX.current = e.touches[0].clientX;
                }
              }}
              onTouchEnd={() => {
                if (!touchStartX.current || !touchEndX.current) return;
                
                const distance = touchStartX.current - touchEndX.current;
                const minSwipeDistance = 50; // 最小スワイプ距離
                
                if (Math.abs(distance) > minSwipeDistance) {
                  if (distance > 0) {
                    // 左にスワイプ（次のステップ）
                    const nextStep = currentStep === 2 ? 0 : currentStep + 1;
                    handleStepChange(nextStep, 'swipe');
                  } else {
                    // 右にスワイプ（前のステップ）
                    const prevStep = currentStep === 0 ? 2 : currentStep - 1;
                    handleStepChange(prevStep, 'swipe');
                  }
                }
                
                touchStartX.current = null;
                touchEndX.current = null;
              }}
            >
              {/* 前のステップボタン */}
              <button
                onClick={() => {
                  const prevStep = currentStep === 0 ? 2 : currentStep - 1;
                  handleStepChange(prevStep);
                }}
                className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-[hsl(var(--theme-foreground))]/50 hover:bg-[hsl(var(--theme-foreground))]/70 text-[hsl(var(--theme-background))] rounded-full p-2 transition-colors"
                aria-label="前のステップ"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              
              {/* ステップ画像 */}
              {currentStep === 0 && (
                <Image
                  src="/LP画像/2.png"
                  alt="ステップ1: ゲームを選択"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              )}
              {currentStep === 1 && (
                <Image
                  src="/LP画像/6.png"
                  alt="ステップ2: 投稿or参加"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              )}
              {currentStep === 2 && (
                <Image
                  src="/LP画像/3.png"
                  alt="ステップ3: ID交換"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              )}
              
              {/* 次のステップボタン */}
          <button
                onClick={() => {
                  const nextStep = currentStep === 2 ? 0 : currentStep + 1;
                  handleStepChange(nextStep);
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-[hsl(var(--theme-foreground))]/50 hover:bg-[hsl(var(--theme-foreground))]/70 text-[hsl(var(--theme-background))] rounded-full p-2 transition-colors"
                aria-label="次のステップ"
          >
                <ChevronRight className="w-5 h-5" />
          </button>
            </div>
          </div>
        </div>
        
        {/* 全デバイス対応セクション */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4">
            <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
              <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6" />
              全デバイス対応
            </h3>
            
            {/* デバイスアイコン */}
            {gameMasterData?.devices && gameMasterData.devices.length > 0 && (
            <div className="flex justify-center items-start gap-2 sm:gap-6 overflow-hidden scale-90 sm:scale-100">
                {gameMasterData.devices.map((device) => (
                  <div key={device.id} className="flex flex-col items-center gap-2 flex-1 max-w-[120px] min-w-0">
                  <div className="bg-[hsl(var(--theme-card))] rounded-lg p-2 sm:p-3 shadow-md w-14 h-14 sm:w-20 sm:h-20 flex items-center justify-center">
                    <Image
                        src={device.iconUrl}
                        alt={device.name}
                      width={40}
                      height={40}
                      className="w-8 h-8 sm:w-12 sm:h-12 object-contain"
                    />
                  </div>
                  <span className="text-[hsl(var(--theme-foreground))] text-[10px] sm:text-xs font-medium text-center">
                      {device.name}
                  </span>
                </div>
              ))}
            </div>
            )}
            
            {/* 機能説明 */}
            <div className="mt-6 space-y-2 text-[hsl(var(--theme-foreground))] text-xs sm:text-sm">
              <p className="text-center font-semibold">
                ✓ 募集するデバイスで絞り込み可能
              </p>
              <p className="text-center font-semibold">
                ✓ 検索条件でデバイスを合わせられる
              </p>
              <p className="text-center text-xs text-[hsl(var(--theme-foreground))]/80 mt-2">
                同じデバイス同士でマッチングできるから、<br />
                クロスプレイ対応ゲームでも安心
              </p>
            </div>
          </div>
        </div>
        
        {/* SoloSq機能セクション */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
                  <SoloSqIcon scale={0.8} />
                  SoloSq機能
                </h3>
                <p className="text-[hsl(var(--theme-foreground))] text-xs sm:text-sm text-center leading-relaxed mt-2">
                  ソロ勢を自動マッチング<br />
                  ランク・プレイスタイルが合う仲間を自動で見つけます
                </p>
              </div>
              {/* SoloSq機能画像 */}
              <div className="rounded-lg flex items-center justify-center w-full max-w-[500px] sm:max-w-[560px] lg:max-w-[620px] mx-auto aspect-[3/2] overflow-hidden">
                <Image
                  src="/LP画像/8.png"
                  alt="SoloSq機能"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              </div>
            </div>
          </div>
        </div>
        
        {/* マイクリップ機能セクション */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
                  <Paperclip className="w-5 h-5 sm:w-6 sm:h-6" />
                  マイクリップ機能
                </h3>
                <p className="text-[hsl(var(--theme-foreground))] text-xs sm:text-sm text-center leading-relaxed mt-2">
                  プロフィールにクリップを追加<br />
                  自分の実力を動画でアピールできます
                </p>
              </div>
              {/* マイクリップ機能画像 */}
              <div className="rounded-lg flex items-center justify-center w-full max-w-[500px] sm:max-w-[560px] lg:max-w-[620px] mx-auto aspect-[3/2] overflow-hidden">
                <Image
                  src="/LP画像/1.png"
                  alt="マイクリップ機能"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              </div>
            </div>
          </div>
        </div>
        
        {/* フルパで成立機能セクション */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
                  <ShieldUser className="w-5 h-5 sm:w-6 sm:h-6" />
                  フルパで成立機能
                </h3>
                <p className="text-[hsl(var(--theme-foreground))] text-xs sm:text-sm text-center leading-relaxed mt-2">
                  この機能をオンにすると、<br />
                  フルパになるまでID交換を待機<br />
                  気まずい待ち時間をカット。確実にフルパで始められます
                </p>
              </div>
              {/* フルパで成立機能画像 */}
              <div className="rounded-lg flex items-center justify-center w-full max-w-[500px] sm:max-w-[560px] lg:max-w-[620px] mx-auto aspect-[3/2] overflow-hidden">
                <Image
                  src="/LP画像/7.png"
                  alt="フルパで成立機能"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              </div>
            </div>
          </div>
        </div>
        
        {/* 予約でマッチ機能セクション */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
                  <ClipboardClock className="w-5 h-5 sm:w-6 sm:h-6" />
                  予約でマッチ
                </h3>
                <p className="text-[hsl(var(--theme-foreground))] text-xs sm:text-sm text-center leading-relaxed mt-2">
                  開始時間を指定して事前募集<br />
                  学校帰り・仕事帰りに合わせて先にマッチング
                </p>
              </div>
              {/* 予約でマッチ機能画像 */}
              <div className="rounded-lg flex items-center justify-center w-full max-w-[500px] sm:max-w-[560px] lg:max-w-[620px] mx-auto aspect-[3/2] overflow-hidden">
                <Image
                  src="/LP画像/5.png"
                  alt="予約でマッチ機能"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              </div>
            </div>
          </div>
        </div>
        
        {/* ロール別に検索機能セクション */}
        <div className="mt-8 w-full max-w-4xl mx-auto">
          <div className="bg-black/30 sm:bg-black/20 rounded-lg border border-[hsl(var(--theme-secondary))] px-4 py-6 space-y-4">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-[hsl(var(--theme-foreground))] font-bold text-lg sm:text-xl text-center flex items-center justify-center gap-2">
                  <UserCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                  ロール別に検索
                </h3>
                <p className="text-[hsl(var(--theme-foreground))] text-xs sm:text-sm text-center leading-relaxed mt-2">
                  希望するロールでマッチング<br />
                  面倒な譲り合いなしに、スムーズにパーティを組めます
                </p>
              </div>
              {/* ロール別に検索機能画像 */}
              <div className="rounded-lg flex items-center justify-center w-full max-w-[500px] sm:max-w-[560px] lg:max-w-[620px] mx-auto aspect-[3/2] overflow-hidden">
                <Image
                  src="/LP画像/4.png"
                  alt="ロール別に検索機能"
                  width={620}
                  height={413}
                  quality={95}
                  className="w-full h-full object-cover rounded-lg border border-[hsl(var(--theme-secondary))]"
                />
              </div>
            </div>
          </div>
        </div>
        
        {/* 5. Discord CTA（小さめ、補完的） */}
        <div className="mt-12 w-full max-w-2xl mx-auto mb-16">
          <div className="bg-black/30 sm:bg-black/20 rounded-2xl border border-amber-400/70 px-5 py-8 text-center space-y-6">
            <div className="space-y-2">
              <h3 className="text-[hsl(var(--theme-foreground))] text-2xl font-bold flex items-center justify-center gap-2">
                <Users className="w-6 h-6" />
                コミュニティに参加
              </h3>
              <p className="text-sm text-[hsl(var(--theme-foreground))]/90 font-semibold">開発者と直接つながる</p>
              <p className="text-xs text-[hsl(var(--theme-foreground))]/80 leading-relaxed">
                フィードバックや質問、新機能の要望など、コミュニティで一緒にサービスを育てませんか？
              </p>
            </div>
            <div className="space-y-4 text-left">
              <div className="rounded-2xl border border-[hsl(var(--theme-secondary))]/60 bg-black/40 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[hsl(var(--theme-foreground))]">
                  <MessageCircle className="w-4 h-4 text-secondary" />
                  いつでも相談OK
                </div>
                <p className="text-xs text-[hsl(var(--theme-foreground))]/80 leading-relaxed">
                  サービスの使い方から細かな不具合まで、開発チームに直接声を届けられます。
                </p>
                <div className="border-t border-white/10 pt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[hsl(var(--theme-foreground))]">
                    <ExternalLink className="w-4 h-4 text-secondary" />
                    サポートも充実
                  </div>
                  <p className="text-xs text-[hsl(var(--theme-foreground))]/80 leading-relaxed">
                    困りごとがあれば Discord 内で <strong className="text-amber-200">たすく / @plas9</strong> にDMするか、投稿フォームへお気軽にご連絡ください。
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <a
                href="https://discord.gg/aETGfuBgFy"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-cta border border-amber-400/80 no-underline font-semibold py-3 px-6 text-base rounded-full text-center shadow-lg hover:shadow-xl transition-shadow inline-flex items-center justify-center gap-2 min-w-[220px]"
              >
                <ExternalLink className="w-4 h-4" />
                Discordコミュニティに参加
              </a>
              <p className="text-[10px] text-[hsl(var(--theme-foreground))]/70">
                ボタンを押すとDiscordが新しいタブで開きます
              </p>
            </div>
          </div>
        </div>
      </main>
      <Suspense fallback={null}>
        <LPFooter />
      </Suspense>
    </div>
  );
}
