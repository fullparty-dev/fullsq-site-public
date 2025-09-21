"use client";

// 未使用の型定義をコメントアウト
/*
type UserGameProfileRow = {
  ingame_id?: Record<string, string> | null;
  ingameId?: Record<string, string> | null;
  vc_id?: Record<string, string> | null;
  vcId?: Record<string, string> | null;
  owned_games?: string[] | null;
  ownedGames?: string[] | null;
  owned_vc_tools?: string[] | null;
  ownedVcTools?: string[] | null;
  is_discord_linked?: boolean | null;
  isDiscordLinked?: boolean | null;
  last_matched_user_ids?: string[] | null;
  lastMatchedUserIds?: string[] | null;
  hosted_party_count?: number | null;
  hostedPartyCount?: number | null;
  joined_party_count?: number | null;
  joinedPartyCount?: number | null;
  reputation_score?: number | null;
  reputationScore?: number | null;
  joined_party_ids?: string[] | null;
  joinedPartyIds?: string[] | null;
  updated_at?: string | null;
  updatedAt?: string | null;
}
*/
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";


import { getAuthHeaders } from "@/lib/auth";
import { PublicAuthGuard } from "@/components/ui/auth-guard";
import MyProfileView from "@/components/profile/MyProfileView";
import UserProfileView from "@/components/profile/UserProfileView";

import { Button } from "@/components/ui/button";
import { CommonHeader } from "@/components/home/HomeHeader";

import { User as UserIcon } from "lucide-react";
import type { User, UserGameProfile } from "@/types/schema";


// Supabase クライアント

// 未使用の型定義をコメントアウト
/*
type ProfileRow = {
  id: string;
  display_id?: string | null;
  name?: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
  bio?: string | null;
  clip_url?: string | null;
  devices?: string[] | null;
  created_at?: string | null;
  updated_at?: string | null;
  created_by?: "email" | "discord" | "google" | null;
  terms_accepted_at?: string | null;
  is_first_login_complete?: boolean | null;
  invite_code?: string | null;
  used_invite_code?: string | null;
};
*/



// 未使用の関数をコメントアウト
// function mapDbRowToUser(row: ProfileRow | null): User | null {
//   if (!row) return null;
//   return {
//     id: row.id,
//     displayID: row.display_id ?? "",
//     name: row.name ?? "",
//     avatarUrl: row.avatar_url ?? undefined,
//     bannerUrl: row.banner_url ?? undefined,
//     bio: row.bio ?? undefined,
//     clipUrl: row.clip_url ?? undefined,
//     devices: row.devices ?? [],
//     createdAt: row.created_at ?? new Date().toISOString(),
//     updatedAt: row.updated_at ?? new Date().toISOString(),
//     createdBy: (row.created_by as User["createdBy"]) ?? "email",
//     termsAcceptedAt: row.terms_accepted_at ?? new Date().toISOString(),
//     isFirstLoginComplete: !!row.is_first_login_complete,
//     inviteCode: row.invite_code ?? "",
//     usedInviteCode: row.used_invite_code ?? undefined,
//     deletedAt: undefined,
//   };
// }

// 未使用の関数をコメントアウト
/*
function normalizeGameProfile(row: UserGameProfileRow | null, userId: string): UserGameProfile {
  // 型安全な初期化
  const ingameIdRaw = row?.ingame_id ?? row?.ingameId ?? {};
  const vcIdRaw = row?.vc_id ?? row?.vcId ?? {};
  
  const ingameId = isRecordString(ingameIdRaw) ? ingameIdRaw : {};
  const vcId = isRecordString(vcIdRaw) ? vcIdRaw : {};

  const og = row?.owned_games ?? row?.ownedGames;
  const ownedGames: string[] = isStringArray(og) ? og : [];

  const ovt = row?.owned_vc_tools ?? row?.ownedVcTools;
  const ownedVcTools: string[] = isStringArray(ovt) ? ovt : [];

  const isDiscordLinked = !!(row?.is_discord_linked ?? row?.isDiscordLinked);

  const lmu = row?.last_matched_user_ids ?? row?.lastMatchedUserIds;
  const lastMatchedUserIds: string[] = isStringArray(lmu) ? lmu : [];

  const hpcRaw = row?.hosted_party_count ?? row?.hostedPartyCount;
  const hostedPartyCount: number = isNumber(hpcRaw) ? hpcRaw : 0;

  const jpcRaw = row?.joined_party_count ?? row?.joinedPartyCount;
  const joinedPartyCount: number = isNumber(jpcRaw) ? jpcRaw : 0;

  const rsRaw = row?.reputation_score ?? row?.reputationScore;
  const reputationScore: number = isNumber(rsRaw) ? rsRaw : 0;

  const jpi = row?.joined_party_ids ?? row?.joinedPartyIds;
  const joinedPartyIds: string[] = isStringArray(jpi) ? jpi : [];

  const updatedAtRaw = row?.updated_at ?? row?.updatedAt;
  const updatedAt: string = typeof updatedAtRaw === 'string' ? updatedAtRaw : new Date().toISOString();

  return {
    userId,
    ingameId,
    vcId,
    ownedGames,
    ownedVcTools,
    isDiscordLinked,
    lastMatchedUserIds,
    hostedPartyCount,
    joinedPartyCount,
    reputationScore,
    joinedPartyIds,
    updatedAt,
  };
}
*/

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




  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        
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
          // useRequireAuthで認証チェック済み、userDataがあればそれを使用
          if (userData && userData.id === meUid) {
            setUser(userData);
            setGameProfile(userData.gameProfile || null);
            setLoading(false);
            return;
          }
          
          // userDataがない場合はAPIから取得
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
            } else {
              throw new Error('プロフィールの取得に失敗しました');
            }
          } catch (error) {
            console.error('Failed to load profile:', error);
            throw error;
          }
          
          setLoading(false);
          return;
        }

        // /profile/[displayId] → 公開プロフィール
        try {
          const response = await fetch(`/api/user/${displayId}/profile`);
          
          if (!mounted) return;

          if (response.ok) {
            const data = await response.json();
            setUser(data.data);
            setGameProfile(data.data?.gameProfile || null);
          } else if (response.status === 404) {
            throw new Error('ユーザーが見つかりません');
          } else {
            throw new Error('プロフィールの取得に失敗しました');
          }
        } catch (error) {
          console.error('Failed to load public profile:', error);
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
  }, [displayId, isMeRoute, meUid, userData, isAuthenticated, isInitialized]);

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
                      <Link href="/home/history">ホームに戻る</Link>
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
                    <Link href="/home/history">ホームに戻る</Link>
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
  const shouldShowBackButton = isMeRoute ? false : isAuthenticated;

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
      </div>
    </PublicAuthGuard>
  );
}