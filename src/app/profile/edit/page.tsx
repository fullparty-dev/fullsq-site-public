"use client";

import ProfileForm from "@/components/profile/ProfileForm";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";
import { LoginRequiredFallback } from "@/components/ui/login-required-fallback";

export default function EditProfilePage() {
  const fallback = (
    <LoginRequiredFallback
      description="プロフィールを編集するにはアカウントが必要です。"
      loginHref="/auth/login?next=/profile/edit"
    />
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="max-w-2xl mx-auto px-4 p-4 bg-background">
        <ProfileForm />
      </div>
    </ProtectedAuthGuard>
  );
}
