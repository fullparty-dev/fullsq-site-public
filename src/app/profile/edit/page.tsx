"use client";

import ProfileForm from "@/components/profile/ProfileForm";
import { CenteredContainer } from "@/components/layout/CenteredContainer";

export default function EditProfilePage() {
  return (
    <CenteredContainer className="p-4 bg-white">
      <ProfileForm />
    </CenteredContainer>
  );
}
