import { Shield } from "lucide-react";

import { CommonHeader } from "@/components/home/HomeHeader";
import { DevelopmentCard } from "@/components/ui/development-card";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/home/participating" showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <DevelopmentCard 
          title="プライバシー設定" 
          description="プライバシー設定機能は近日公開予定です。"
          icon={Shield}
        />
      </div>
    </div>
  );
}
