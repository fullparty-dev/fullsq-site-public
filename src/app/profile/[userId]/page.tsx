"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import MyProfileView from "@/components/profile/MyProfileView";
import { CenteredContainer } from "@/components/layout/CenteredContainer";

// Supabase クライアント
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// DB行 → UI用User へのざっくりマッピング（snake/camel両対応）
function mapDbRowToUser(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    displayID: row.display_id ?? row.displayID ?? "",
    name: row.name ?? "",
    avatarUrl: row.avatar_url ?? row.avatarUrl ?? undefined,
    bannerUrl: row.banner_url ?? row.bannerUrl ?? undefined,
    bio: row.bio ?? undefined,
    clipUrl: row.clip_url ?? row.clipUrl ?? undefined,
    devices: row.devices ?? [],
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.updatedAt ?? new Date().toISOString(),
    createdBy: row.created_by ?? row.createdBy ?? "email",
    termsAcceptedAt: row.terms_accepted_at ?? row.termsAcceptedAt ?? new Date().toISOString(),
    isFirstLoginComplete: row.is_first_login_complete ?? row.isFirstLoginComplete ?? false,
    inviteCode: row.invite_code ?? row.inviteCode ?? "",
    usedInviteCode: row.used_invite_code ?? row.usedInviteCode ?? undefined,
    deletedAt: row.deleted_at ?? row.deletedAt ?? undefined,
  } as any;
}

export default function UserProfilePage() {
  const [meUid, setMeUid] = useState<string | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [gameProfile, setGameProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        // 認証ユーザーの取得
        const [{ data: sessionData }, { data: userData }] = await Promise.all([
          supabase.auth.getSession(),
          supabase.auth.getUser(),
        ]);
        const uid = userData.user?.id ?? null;
        if (!mounted) return;
        setMeUid(uid);

        if (!uid) {
          setError("未ログインです。ログイン後にプロフィールを表示します。");
          setLoading(false);
          return;
        }

        // 自分のプロフィール行を取得（テーブル名は `profiles` を想定。必要なら変更）
        const { data: profileRow, error: profileErr } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", uid)
          .is("deleted_at", null)
          .single();

        if (profileErr) {
          setError(profileErr.message);
          setLoading(false);
          return;
        }

        const mapped = mapDbRowToUser(profileRow);
        setUser(mapped);

        // ゲームプロフィール（存在しない場合は無視）
        const { data: gpRow } = await supabase
          .from("user_game_profiles")
          .select("*")
          .or(`user_id.eq.${uid},userId.eq.${uid}`)
          .maybeSingle();
        setGameProfile(gpRow ?? null);
      } catch (e: any) {
        setError(e?.message ?? "読み込みに失敗しました");
      } finally {
        mounted && setLoading(false);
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
  }, []);

  if (loading) return <div>読み込み中...</div>;
  if (error) return <div>{error}</div>;
  if (!user) return <div>プロフィールが見つかりませんでした。</div>;

  return (
    <CenteredContainer className="p-4 bg-white">
      <MyProfileView user={user} gameProfile={gameProfile} isSelf />
    </CenteredContainer>
  );
}