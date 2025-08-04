"use client";
import { useParams } from "next/navigation";
import { mockUsers, mockUserGameProfiles } from "@/lib/mock/users";
import UserProfileView from "@/components/profile/UserProfileView";
import MyProfileView from "@/components/profile/MyProfileView";
import { useAuthStore } from "@/lib/stores/authStore";

export default function UserProfilePage() {
  const { userId } = useParams();

  const user = mockUsers.find((u) => u.id === userId);
  const gameProfile = mockUserGameProfiles.find((g) => g.userId === userId);

  if (!userId || !user || !gameProfile) {
    return <div>該当するユーザーが見つかりませんでした。</div>;
  }

  const currentUser = useAuthStore((state) => state.userData);

  if (currentUser?.id === userId) {
    return <MyProfileView user={user} gameProfile={gameProfile} />;
  }

  return <UserProfileView user={user} gameProfile={gameProfile} />;
}