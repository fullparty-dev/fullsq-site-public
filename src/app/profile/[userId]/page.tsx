"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { mockUsers, mockUserGameProfiles } from "@/lib/mock/users";
import UserProfileView from "@/components/profile/UserProfileView";
import MyProfileView from "@/components/profile/MyProfileView";
import { CenteredContainer } from "@/components/layout/CenteredContainer";

// Supabase クライアント（環境変数は既存のものを利用）
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function UserProfilePage() {
  const { userId } = useParams();
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  // 認証ユーザーの同期（リロード・他タブ操作にも追従）
  useEffect(() => {
    let mounted = true;

    async function sync() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!mounted) return;
      setAuthUid(user?.id ?? null);
      setChecking(false);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUid(session?.user?.id ?? null);
    });

    sync();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 既存のモックからページ対象ユーザーを取得（表示データは当面モックのまま）
  const targetUser = mockUsers.find((u) => u.id === String(userId));
  const targetGameProfile = mockUserGameProfiles.find((g) => g.userId === String(userId));

  if (!userId || !targetUser || !targetGameProfile) {
    return <div>該当するユーザーが見つかりませんでした。</div>;
  }

  if (checking) {
    return <div>認証情報を確認中...</div>;
  }

  // 自分のページかどうか：SupabaseのUIDとパラメータを比較
  // ※ ルーティングがアプリ内ユーザーIDの場合は、UID→アプリIDのマッピングが別途必要です
  const isSelf = authUid === String(userId);

  if (isSelf) {
    return (
      <CenteredContainer className="p-4 bg-white">
        <MyProfileView user={targetUser} gameProfile={targetGameProfile} isSelf={true} />
      </CenteredContainer>
    );
  }

  return (
    <CenteredContainer className="p-4 bg-white">
      <UserProfileView user={targetUser} gameProfile={targetGameProfile} />
    </CenteredContainer>
  );
}