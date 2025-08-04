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
    <div className="min-h-screen bg-white p-4">
      <div className="h-full relative flex flex-col">
        <div className="flex-1 overflow-y-auto max-h-full p-4 text-sm text-black space-y-6">
          <ProfileLayout user={user} userGameProfile={gameProfile} isSelf={false} />
        </div>
        <div className="h-28" />
      </div>
    </div>
  );
}
