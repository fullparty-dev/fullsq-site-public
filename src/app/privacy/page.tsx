import PrivacySettingsForm from "@/components/settings/PrivacySettingsForm";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8 pb-32">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            <PrivacySettingsForm />
          </div>
        </div>
      </main>
    </div>
  );
}
