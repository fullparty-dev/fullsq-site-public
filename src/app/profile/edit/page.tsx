"use client";

import ProfileForm from "@/components/profile/ProfileForm";
import { CenteredContainer } from "@/components/layout/CenteredContainer";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function EditProfilePage() {
  useRequireAuth({
    redirectTo: '/auth/login?next=/profile/edit',
    requireProfileComplete: false,
  });

  return (
    <CenteredContainer className="p-4 bg-white">
      <ProfileForm />
    </CenteredContainer>
  );
}
