"use client";

import type { User, UserGameProfile } from "@prisma/client";
import { User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { CommonHeader } from "@/components/home/HomeHeader";
import MyProfileView from "@/components/profile/MyProfileView";
import UserProfileView from "@/components/profile/UserProfileView";
import { PublicAuthGuard } from "@/components/ui/auth-guard";
import { Button } from "@/components/ui/button";
import { UserSearchButton } from "@/components/ui/user-search-button";

import { useAuth } from "@/hooks/useAuth";
import { getAuthHeaders } from "@/lib/auth";



export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();

  // `/profile/me` は自分、それ以外は displayID として扱う
  const raw = String(userId || "");
  const isMeRoute = raw.toLowerCase() === "me";
  const displayId = raw.replace(/^@/, "").toLowerCase();

  // useAuthフックから認証状態を取得
  const { user: authUser, userData, isAuthenticated, isInitialized } = useAuth();
  const meUid = authUser?.id || null;
  
  const [user, setUser] = useState<User | null>(null);
  const [gameProfile, setGameProfile] = useState<UserGameProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 前回のdisplayIdを追跡（不要な再読み込みを防ぐため）
  const prevDisplayIdRef = useRef<string | null>(null);
  const loadedDisplayIdRef = useRef<string | null>(null);
  const hasUserDataForMe = useMemo(() => {
    if (!isMeRoute || !userData || !meUid) {
      return false;
    }
    return userData.id === meUid;
  }, [isMeRoute, meUid, userData]);

  // /profile/me の場合のみ userData を監視するuseEffect
  useEffect(() => {
    if (!isMeRoute || !isInitialized || !isAuthenticated) return;
    if (!userData || userData.id !== meUid) return;
    
    // userDataがある場合はそれを使用（再読み込み不要）
    setUser(userData);
    setGameProfile(userData.gameProfile || null);
    setLoading(false);
  }, [isMeRoute, isInitialized, isAuthenticated, userData, meUid]);

  // プロフィールデータ取得のメインuseEffect
  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        // /profile/me → 自分のプロフィール
        if (isMeRoute) {
          // 認証が完了していない場合は待機
          if (!isInitialized) {
            setLoading(false);
            return;
          }
          
          // 未認証の場合はCTA画面が表示されるので、ここでは何もしない
          if (!isAuthenticated) {
            setLoading(false);
            return;
          }
          
          // userDataがある場合は上のuseEffectで処理されるので、ここではスキップ
          if (hasUserDataForMe) {
            return;
          }
          
          // userDataがない場合はAPIから取得
          setLoading(true);
          setError(null);
          try {
            const headers = await getAuthHeaders();
            
            // 認証ヘッダーが空の場合は認証エラー
            if (!headers.Authorization) {
              throw new Error('認証が必要です');
            }
            
            const response = await fetch('/api/user/profile', {
              headers,
            });

            if (!mounted) return;

            if (response.ok) {
              const data = await response.json();
              setUser(data.user);
              setGameProfile(data.user?.gameProfile || null);
            } else if (response.status === 401) {
              throw new Error('認証が必要です');
            } else if (response.status === 403) {
              // BAN状態のユーザーの場合
              const errorData = await response.json().catch(() => ({}));
              if (errorData.error === 'Account is banned') {
                throw new Error('BANNED_USER');
              }
              throw new Error('プロフィールの取得に失敗しました');
            } else {
              throw new Error('プロフィールの取得に失敗しました');
            }
          } catch (error) {
            // エラーログは既にUIで通知するためconsoleは不要
            throw error;
          }
          
          setLoading(false);
          return;
        }

        // /profile/[displayId] → 公開プロフィール
        // 同じdisplayIdの場合は再読み込みをスキップ
        if (
          prevDisplayIdRef.current === displayId &&
          loadedDisplayIdRef.current === displayId
        ) {
          setLoading(false);
          return;
        }

        // displayIdが変わった場合のみ読み込み状態を表示
        if (prevDisplayIdRef.current !== displayId) {
          setLoading(true);
          setError(null);
          prevDisplayIdRef.current = displayId;
          loadedDisplayIdRef.current = null;
        }

        try {
          const response = await fetch(`/api/user/${displayId}/profile`);
          
          if (!mounted) return;

          if (response.ok) {
            const data = await response.json();
            setUser(data.data);
            setGameProfile(data.data?.gameProfile || null);
            loadedDisplayIdRef.current =
              data.data?.displayID?.toLowerCase() ?? displayId;
          } else if (response.status === 404) {
            throw new Error('ユーザーが見つかりません');
          } else {
            throw new Error('プロフィールの取得に失敗しました');
          }
        } catch (error) {
          // エラーログは既にUIで通知するためconsoleは不要
          throw error;
        }
        
        setLoading(false);
      } catch (e: unknown) {
        if (!mounted) return;
        const msg = e instanceof Error ? e.message : "読み込みに失敗しました";
        setError(msg);
        setLoading(false);
      }
    }

    load();

    return () => {
      mounted = false;
    };
    // userDataを依存配列から削除（他のユーザーのプロフィールでは不要な再実行を防ぐ）
    // isMeRouteの場合は上のuseEffectでuserDataを処理
  }, [displayId, isMeRoute, isAuthenticated, isInitialized, hasUserDataForMe]);

  // /profile/meで未認証の場合はCTA画面を表示
  if (isMeRoute && isInitialized && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBackButton={false} showBorder={true} />
        </header>
        <main className="pt-16 px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <UserIcon className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
                <h2 className="text-xl font-semibold mb-4 text-foreground">プロフィールを利用するにはアカウントが必要です</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  プロフィールの確認や編集を行うには、アカウントを作成してログインしてください。
                </p>
              </div>
            </div>
          </div>
        </main>
        
        {/* ユーザー検索ボタン */}
        <UserSearchButton />
      </div>
    );
  }

  // 認証状態の初期化中またはローディング中
  const showLoading = loading || (isMeRoute && !isInitialized && isAuthenticated);
  
    
  if (showLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBackButton={!isMeRoute && isAuthenticated} showBorder={true} />
        </header>
        <main className="pt-16 px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6 flex justify-center">
              <div className="text-muted-foreground">読み込み中...</div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBackButton={!isMeRoute && isAuthenticated} showBorder={true} />
        </header>
        <main className="pt-16 px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <div className="text-destructive mb-4">{error}</div>
                <div className="flex gap-4 justify-center">
                  {error === '認証が必要です' ? (
                    <Button asChild>
                      <Link href="/auth/login">ログイン</Link>
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link href="/home/participating">ホームに戻る</Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }



  if (!user) {
    // BAN状態のユーザーの場合の特別な表示
    if (error === 'BANNED_USER') {
      return (
        <div className="min-h-screen bg-background">
          <header className="fixed top-0 left-0 right-0 z-50 bg-card">
            <CommonHeader showBackButton={false} showBorder={true} />
          </header>
          <main className="pt-16 px-4 py-8">
            <div className="max-w-4xl mx-auto">
              <div className="pt-6">
                <div className="text-center py-12">
                  <div className="mx-auto mb-6 w-16 h-16 bg-[hsl(var(--state-error-bg))] rounded-full flex items-center justify-center">
                    <UserIcon className="h-8 w-8 text-[hsl(var(--state-error))]" />
                  </div>
                  <h2 className="text-xl font-semibold mb-4 text-foreground">アカウントが停止されています</h2>
                  <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                    このアカウントは利用規約違反により停止処分を受けています。
                  </p>
                  <div className="space-y-3">
                    <Button asChild>
                      <Link href="/auth/login">ログイン</Link>
                    </Button>
                    <div>
                      <Button variant="outline" asChild>
                        <a href="https://discord.gg/aETGfuBgFy" target="_blank" rel="noopener noreferrer">
                          異議申し立て（Discord）
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBackButton={!isMeRoute && isAuthenticated} showBorder={true} />
        </header>
        <main className="pt-16 px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <UserIcon className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
                <h2 className="text-xl font-semibold mb-4 text-foreground">ユーザーが見つかりません</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  指定されたユーザーは存在しないか、削除されている可能性があります。
                </p>
                                  <Button asChild>
                    <Link href="/home/participating">ホームに戻る</Link>
                  </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isSelf = meUid !== null && user?.id === meUid;

  // 戻り先のパスを決定
  const getBackToPath = () => {
    // ブラウザの履歴を確認して、適切な戻り先を決定
    if (typeof window !== 'undefined' && window.history.length > 1) {
      // 履歴がある場合は、前のページに戻る
      return null; // nullを返すとrouter.back()が実行される
    } else {
      // 履歴がない場合は、参加中タブに戻る
      return '/home/participating';
    }
  };

  // 戻るボタンの表示条件を改善
  // /profile/me の場合は戻るボタンを表示しない
  // それ以外（他のユーザーのプロフィール）の場合は常に戻るボタンを表示
  const shouldShowBackButton = !isMeRoute;

  return (
    <PublicAuthGuard>
      <div className="min-h-screen bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader 
            showBackButton={shouldShowBackButton} 
            backTo={getBackToPath()} 
            showBorder={true} 
          />
        </header>
        <main className="pt-16">
          <div className="max-w-2xl mx-auto px-4 p-4 bg-background">
            {isSelf ? (
              <MyProfileView user={user} gameProfile={gameProfile} isSelf />
            ) : (
              <UserProfileView user={user} gameProfile={gameProfile} />
            )}
          </div>
        </main>
        
        {/* ユーザー検索ボタン */}
        <UserSearchButton />
      </div>
    </PublicAuthGuard>
  );
}