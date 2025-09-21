


"use client";

import { ProfileIDForm } from "@/components/profile/ProfileIDForm";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";
import { Button } from "@/components/ui/button";

export default function ProfileEditIDsPage() {
  const fallback = (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">ログインが必要です</h2>
        <p className="text-muted-foreground mb-4">
          プロフィールIDを編集するにはアカウントが必要です。
        </p>
        <Button asChild>
          <a href="/auth/login?next=/profile/edit/IDs">ログイン</a>
        </Button>
      </div>
    </div>
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="max-w-2xl mx-auto px-4 p-4 bg-background">
        <ProfileIDForm />
      </div>
    </ProtectedAuthGuard>
  );
}