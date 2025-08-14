


"use client";

import { CenteredContainer } from "@/components/layout/CenteredContainer";
import { ProfileIDForm } from "@/components/profile/ProfileIDForm";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function ProfileEditIDsPage() {
  useRequireAuth({
    redirectTo: '/auth/login?next=/profile/edit/IDs',
    requireProfileComplete: false,
  });

  return (
    <CenteredContainer className="p-4 bg-white">
      <ProfileIDForm />
    </CenteredContainer>
  );
}