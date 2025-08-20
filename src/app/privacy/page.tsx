import PrivacySettingsForm from "@/components/settings/PrivacySettingsForm";
import { CommonHeader } from "@/components/home/HomeHeader";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} />
      </header>
      <main className="pt-16 px-4 py-8 pb-20">
        <PrivacySettingsForm />
      </main>
    </div>
  );
}
