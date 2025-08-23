import { DevelopmentCard } from "@/components/ui/development-card";
import { CommonHeader } from "@/components/home/HomeHeader";
import { Bell } from "lucide-react";

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <DevelopmentCard 
          title="通知" 
          description="通知機能は現在開発中です。"
          icon={Bell}
        />
      </div>
    </div>
  );
}
