"use client";
import { useParams } from "next/navigation";
import { mockUsers, mockUserGameProfiles } from "@/lib/mock/users";
import UserProfileView from "@/components/profile/UserProfileView";
import MyProfileView from "@/components/profile/MyProfileView";

export default function UserProfilePage() {
  const { userId } = useParams();
  const user = mockUsers.find((u) => u.id === userId);
  const gameProfile = mockUserGameProfiles.find((g) => g.userId === userId);
  const currentUser = mockUsers[0]; // ← 仮に user1 をログイン中として扱う

  if (!userId || !user || !gameProfile) {
    return <div>該当するユーザーが見つかりませんでした。</div>;
  }

  const isSelf = currentUser?.id === String(userId);

  if (isSelf) {
    return <MyProfileView user={user} gameProfile={gameProfile} isSelf={true} />;
  }

  return <UserProfileView user={user} gameProfile={gameProfile} />;
}