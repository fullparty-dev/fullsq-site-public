"use client";

import EditProfileForm from "@/components/profile/EditProfileForm";

export default function EditProfilePage() {
  return (
    <div className="py-10 px-4">
      <h1 className="text-2xl font-bold mb-6">プロフィール編集</h1>
      <EditProfileForm />
    </div>
  );
}
