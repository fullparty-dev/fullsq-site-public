


"use client";


import { ProfileIDForm } from "@/components/profile/ProfileIDForm";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function ProfileEditIDsPage() {
  useRequireAuth({
    redirectTo: '/auth/login?next=/profile/edit/IDs',
    requireProfileComplete: false,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 p-4 bg-background">
      <ProfileIDForm />
    </div>
  );
}