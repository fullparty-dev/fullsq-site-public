export const dynamic = 'force-dynamic';

import { CommonHeader } from "@/components/home/HomeHeader";
import AccountSettingsForm from "@/components/settings/AccountSettingsForm";

export default function AccountPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/home/participating" showBorder={true} />
      </header>
      <main className="pt-16 px-4 py-8 pb-20">
        <AccountSettingsForm />
      </main>
    </div>
  );
}
