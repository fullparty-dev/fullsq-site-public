"use client";

import { ProfileLayout } from "@/components/profile/ProfileLayout";
import type { User, UserGameProfile } from "@/types/schema";

type Props = {
  user: User;
  gameProfile?: UserGameProfile | null;
};

export default function UserProfileView({ user, gameProfile }: Props) {
  if (!user) {
    return <div className="p-4">プロフィールが見つかりません。</div>;
  }

  return (
    <ProfileLayout 
      user={user} 
      {...(gameProfile ? { userGameProfile: gameProfile } : {})} 
      isSelf={false}
    >
      {/* 他者のプロフィールではID情報は表示しない */}
    </ProfileLayout>
  );
}
