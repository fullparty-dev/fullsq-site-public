"use client";

// DB行の型（user_game_profiles テーブル想定 / snake_case & camelCase 両対応）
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
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import MyProfileView from "@/components/profile/MyProfileView";
import UserProfileView from "@/components/profile/UserProfileView";
import { CenteredContainer } from "@/components/layout/CenteredContainer";
import { Button } from "@/components/ui/button";

import { UserPlus, User as UserIcon } from "lucide-react";
import type { User, UserGameProfile } from "@/types/schema";

// Supabase クライアント
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// DB行の最小型（select('*') の想定カラムだけ）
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



function mapDbRowToUser(row: ProfileRow | null): User | null {
  if (!row) return null;
  return {
    id: row.id,
    displayID: row.display_id ?? "",
    name: row.name ?? "",
    avatarUrl: row.avatar_url ?? undefined,
    bannerUrl: row.banner_url ?? undefined,
    bio: row.bio ?? undefined,
    clipUrl: row.clip_url ?? undefined,
    devices: row.devices ?? [],
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
    createdBy: (row.created_by as User["createdBy"]) ?? "email",
    termsAcceptedAt: row.terms_accepted_at ?? new Date().toISOString(),
    isFirstLoginComplete: !!row.is_first_login_complete,
    inviteCode: row.invite_code ?? "",
    usedInviteCode: row.used_invite_code ?? undefined,
    deletedAt: undefined,
  };
}

function normalizeGameProfile(row: UserGameProfileRow | null, userId: string): UserGameProfile {
  const ingameId = (row?.ingame_id ?? row?.ingameId ?? {}) as Record<string, string>;
  const vcId = (row?.vc_id ?? row?.vcId ?? {}) as Record<string, string>;

  const og = row?.owned_games ?? row?.ownedGames;
  const ownedGames: string[] = Array.isArray(og) ? (og as string[]) : [];

  const ovt = row?.owned_vc_tools ?? row?.ownedVcTools;
  const ownedVcTools: string[] = Array.isArray(ovt) ? (ovt as string[]) : [];

  const isDiscordLinked = !!(row?.is_discord_linked ?? row?.isDiscordLinked);

  const lmu = row?.last_matched_user_ids ?? row?.lastMatchedUserIds;
  const lastMatchedUserIds: string[] = Array.isArray(lmu) ? (lmu as string[]) : [];

  const hpcRaw = row?.hosted_party_count ?? row?.hostedPartyCount;
  const hostedPartyCount: number = typeof hpcRaw === 'number' ? hpcRaw : 0;

  const jpcRaw = row?.joined_party_count ?? row?.joinedPartyCount;
  const joinedPartyCount: number = typeof jpcRaw === 'number' ? jpcRaw : 0;

  const rsRaw = row?.reputation_score ?? row?.reputationScore;
  const reputationScore: number = typeof rsRaw === 'number' ? rsRaw : 0;

  const jpi = row?.joined_party_ids ?? row?.joinedPartyIds;
  const joinedPartyIds: string[] = Array.isArray(jpi) ? (jpi as string[]) : [];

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

export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const router = useRouter();

  // `/profile/me` は自分、それ以外は displayID として扱う
  const raw = String(userId || "");
  const isMeRoute = raw.toLowerCase() === "me";
  const displayId = raw.replace(/^@/, "").toLowerCase();

  const [meUid, setMeUid] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [gameProfile, setGameProfile] = useState<UserGameProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotLoggedIn, setIsNotLoggedIn] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const uid = userData.user?.id ?? null;
        if (!mounted) return;
        setMeUid(uid);

        // /profile/me → 自分のプロフィール
        if (isMeRoute) {
          if (!uid) {
            // 未ログイン時は専用のUIを表示
            setIsNotLoggedIn(true);
            setLoading(false);
            return;
          }
          const { data: meRow, error: meErr } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", uid)
            .single();
          if (meErr) throw meErr;
          setUser(mapDbRowToUser(meRow));

          const { data: gpRow } = await supabase
            .from("user_game_profiles")
            .select("*")
            .eq("user_id", uid)
            .maybeSingle();
          if (gpRow) {
            const gp = normalizeGameProfile(gpRow, uid);
            setGameProfile(gp);
          } else {
            setGameProfile(null);
          }
          setLoading(false);
          return;
        }

        // /profile/[displayId] → 公開プロフィール
        const { data: row, error: e1 } = await supabase
          .from("profiles")
          .select("*")
          .eq("display_id", displayId)
          .single();
        if (e1) throw e1;
        setUser(mapDbRowToUser(row));

        const ownerUid = row?.id as string;
        const { data: gpRow } = await supabase
          .from("user_game_profiles")
          .select("*")
          .eq("user_id", ownerUid)
          .maybeSingle();
        if (gpRow) {
          const gp = normalizeGameProfile(gpRow, ownerUid);
          setGameProfile(gp);
        } else {
          setGameProfile(null);
        }
        setLoading(false);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "読み込みに失敗しました";
        setError(msg);
        setLoading(false);
      }
    }

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setMeUid(session?.user?.id ?? null);
    });

    load();

    return () => {
      mounted = false;
      sub.subscription?.unsubscribe?.();
    };
  }, [displayId, isMeRoute, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="px-4 py-8">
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
        <main className="px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <div className="text-red-500 mb-4">{error}</div>
                <Button asChild>
                  <Link href="/home">ホームに戻る</Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // /profile/me で未ログインの場合（userがnullでも先にチェック）
  if (isMeRoute && isNotLoggedIn) {
    return (
      <div className="min-h-screen bg-background">
        <main className="px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <UserIcon className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
                <h2 className="text-xl font-semibold mb-4">プロフィールを利用するにはアカウントが必要です</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  プロフィールを確認・編集するには、アカウントを作成してログインしてください。
                </p>
                <Button asChild className="gap-2">
                  <Link href="/auth/login">
                    <UserPlus className="h-4 w-4" />
                    アカウント作成・ログイン
                  </Link>
                </Button>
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
        <main className="px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="pt-6">
              <div className="text-center py-12">
                <UserIcon className="h-16 w-16 mx-auto mb-6 text-muted-foreground opacity-50" />
                <h2 className="text-xl font-semibold mb-4">ユーザーが見つかりません</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  指定されたユーザーは存在しないか、削除されている可能性があります。
                </p>
                <Button asChild>
                  <Link href="/home">ホームに戻る</Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isSelf = meUid !== null && user?.id === meUid;

  return (
    <CenteredContainer className="p-4 bg-white">
      {isSelf ? (
        <MyProfileView user={user} gameProfile={gameProfile} isSelf />
      ) : (
        <UserProfileView user={user} gameProfile={gameProfile} />
      )}
    </CenteredContainer>
  );
}