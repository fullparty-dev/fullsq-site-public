"use client";
import { useParams } from "next/navigation";
import { mockUsers, mockUserGameProfiles } from "@/lib/mock/users";
import UserProfileView from "@/components/profile/UserProfileView";
import MyProfileView from "@/components/profile/MyProfileView";
import { CenteredContainer } from "@/components/layout/CenteredContainer";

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
    return (
      <CenteredContainer className="p-4 bg-white">
        <MyProfileView user={user} gameProfile={gameProfile} isSelf={true} />
      </CenteredContainer>
    );
  }

  return (
    <CenteredContainer className="p-4 bg-white">
      <UserProfileView user={user} gameProfile={gameProfile} />
    </CenteredContainer>
  );
}