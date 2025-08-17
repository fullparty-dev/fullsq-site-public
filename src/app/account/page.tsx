import AccountSettingsForm from "@/components/settings/AccountSettingsForm";

export default function AccountPage() {
  return (
    <div className="min-h-screen bg-background pb-20">
      <main className="px-4 py-8">
        <AccountSettingsForm />
      </main>
    </div>
  );
}
