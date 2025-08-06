import UserSettingsForm from "@/components/settings/UserSettingsForm";
import { CenteredContainer } from "@/components/layout/CenteredContainer";

export default function SettingsPage() {
  return (
    <CenteredContainer className="py-10 px-4">
      <h1 className="text-2xl font-bold mb-6">ユーザー設定</h1>
      <UserSettingsForm />
    </CenteredContainer>
  );
}