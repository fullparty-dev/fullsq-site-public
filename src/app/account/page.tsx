import AccountSettingsForm from "@/components/settings/AccountSettingsForm";

export default function AccountPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8 pb-40 md:pb-40 pb-60">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            <AccountSettingsForm />
          </div>
        </div>
      </main>
    </div>
  );
}
