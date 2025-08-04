"use client";

import { User, UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";

type Props = {
  user: User;
  gameProfile: UserGameProfile;
};

export default function UserProfileView({ user, gameProfile }: Props) {
  if (!user || !gameProfile) {
    return <div className="p-4">ユーザー情報を取得できませんでした。</div>;
  }

  return (
    <div className="min-h-screen bg-white">
      <ProfileLayout user={user} userGameProfile={gameProfile} isSelf={false} />
      <div className="h-28" />
    </div>
  );
}
