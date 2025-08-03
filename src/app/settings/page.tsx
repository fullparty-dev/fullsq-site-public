import UserSettingsForm from "@/components/settings/UserSettingsForm";

export default function SettingsPage() {
  return (
    <div className="py-10 px-4">
      <h1 className="text-2xl font-bold mb-6">ユーザー設定</h1>
      <UserSettingsForm />
    </div>
  );
}