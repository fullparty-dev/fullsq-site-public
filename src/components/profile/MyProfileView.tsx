"use client";

import type { User } from "@/types/schema";
import type { UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";
import ProfileIDCards from "@/components/profile/ProfileIDCards";
import IDEditButton from "@/components/profile/IDEditButton";

type MyProfileViewProps = {
  user: User;
  gameProfile: UserGameProfile;
};

export default function MyProfileView({ user, gameProfile }: MyProfileViewProps) {
  return (
    <ProfileLayout user={user} userGameProfile={gameProfile}>
      <IDEditButton />
      <ProfileIDCards gameProfile={gameProfile} />
    </ProfileLayout>
  );
}