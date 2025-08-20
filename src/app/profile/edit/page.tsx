"use client";

import ProfileForm from "@/components/profile/ProfileForm";

import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function EditProfilePage() {
  useRequireAuth({
    redirectTo: '/auth/login?next=/profile/edit',
    requireProfileComplete: false,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 p-4 bg-background">
      <ProfileForm />
    </div>
  );
}
