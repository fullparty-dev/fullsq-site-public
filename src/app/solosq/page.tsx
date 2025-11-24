'use client';

import { CommonHeader } from "@/components/home/HomeHeader";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";
import { DevelopmentCard } from "@/components/ui/development-card";
import { SoloSqIcon } from "@/components/ui/solosq-icon";
import { useAuth } from "@/hooks/useAuth";

function SoloSqPageContent() {
  const { isAuthenticated } = useAuth();
  
  // 認証状態に応じた説明文
  const description = isAuthenticated
    ? "条件を入れると同じ条件同士のソロ勢が自動でマッチする機能は近日公開予定です。"
    : "SoloSqを利用するにはアカウントが必要です。条件を入れると同じ条件同士のソロ勢が自動でマッチする機能です。アカウントを作成してログインしてください。";

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <DevelopmentCard 
          title="SoloSq（ソロスク）" 
          description={description}
          icon={() => <SoloSqIcon />}
        />
      </div>
    </div>
  );
}

export default function SoloSqPage() {
  const fallback = (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <DevelopmentCard 
          title="SoloSq（ソロスク）" 
          description="SoloSqを利用するにはアカウントが必要です。条件を入れると同じ条件同士のソロ勢が自動でマッチする機能です。アカウントを作成してログインしてください。"
          icon={() => <SoloSqIcon />}
        />
      </div>
    </div>
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <SoloSqPageContent />
    </ProtectedAuthGuard>
  );
}

