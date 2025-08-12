


"use client";

import { CenteredContainer } from "@/components/layout/CenteredContainer";
import { ProfileIDForm } from "@/components/profile/ProfileIDForm";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function ProfileEditIDsPage() {
  const { isReady, isLoading } = useRequireAuth({
    redirectTo: '/auth/login?next=/profile/edit/IDs',
    requireProfileComplete: false,
  });

  if (isLoading || !isReady) {
    return (
      <CenteredContainer className="p-4 bg-white">
        <div className="text-center py-12">
          <p className="text-sm text-gray-600">読み込み中...</p>
        </div>
      </CenteredContainer>
    );
  }

  return (
    <CenteredContainer className="p-4 bg-white">
      <ProfileIDForm />
    </CenteredContainer>
  );
}