import NotificationSettingsForm from "@/components/settings/NotificationSettingsForm";

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8 pb-40">
        <div className="max-w-4xl mx-auto">
          <div className="pt-6">
            <NotificationSettingsForm />
          </div>
        </div>
      </main>
    </div>
  );
}
