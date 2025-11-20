export const dynamic = 'force-dynamic';

import { Mail } from "lucide-react";

import { DMInbox } from "@/components/dm/DMInbox";
import { CommonHeader } from "@/components/home/HomeHeader";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";

export default function DmPage() {
  const fallback = (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <div className="text-sm text-muted-foreground flex flex-col items-center gap-2">
          <Mail className="w-8 h-8" />
          <p>DMを利用するにはアカウントが必要です。</p>
          <p>アカウントを作成してログインすると、DMの受信トレイが表示されます。</p>
        </div>
      </div>
    </div>
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="bg-background">
        <header className="fixed top-0 left-0 right-0 z-50 bg-card">
          <CommonHeader showBorder={true} />
        </header>
        {/* ヘッダーにより密着させるため、開始位置を少し上に調整 */}
        <div className="fixed inset-x-0 top-12 bottom-20 flex">
          <DMInbox />
        </div>
      </div>
    </ProtectedAuthGuard>
  );
}