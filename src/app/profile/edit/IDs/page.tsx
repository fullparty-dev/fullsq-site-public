"use client";

import { ProfileIDForm } from "@/components/profile/ProfileIDForm";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";
import { LoginRequiredFallback } from "@/components/ui/login-required-fallback";

export default function ProfileEditIDsPage() {
  const fallback = (
    <LoginRequiredFallback
      description="プロフィールIDを編集するにはアカウントが必要です。"
      loginHref="/auth/login?next=/profile/edit/IDs"
    />
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="max-w-2xl mx-auto px-4 p-4 bg-background">
        <ProfileIDForm />
      </div>
    </ProtectedAuthGuard>
  );
}