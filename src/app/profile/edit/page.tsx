"use client";

import ProfileForm from "@/components/profile/ProfileForm";
import { CenteredContainer } from "@/components/layout/CenteredContainer";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function EditProfilePage() {
  const { isReady, isLoading } = useRequireAuth({
    redirectTo: '/auth/login?next=/profile/edit',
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
      <ProfileForm />
    </CenteredContainer>
  );
}
