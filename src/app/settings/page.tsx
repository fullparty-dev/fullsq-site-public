import UserSettingsForm from "@/components/settings/UserSettingsForm";


export default function SettingsPage() {
    return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            <UserSettingsForm />
          </div>
        </div>
      </main>
    </div>
  );
}