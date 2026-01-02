import { notFound } from "next/navigation";

import { CommonHeader } from "@/components/home/HomeHeader";
import { ProtectedAuthGuard } from "@/components/ui/auth-guard";
import { DMChat } from "@/components/dm/DMChat";
import { prisma } from "@/lib/prisma";

export default async function DisplayIDPage({
  params,
}: {
  params: Promise<{ displayID: string }>;
}) {
  const { displayID } = await params;

  // displayIDからユーザーを取得（大文字小文字を区別しない、BAN中のユーザーは除外）
  const targetUser = await prisma.user.findFirst({
    where: {
      displayID: {
        equals: displayID,
        mode: "insensitive",
      },
      deletedAt: null,
      account: {
        accountStatus: {
          not: "banned",
        },
      },
    },
    select: {
      id: true,
      name: true,
      displayID: true,
      avatarUrl: true,
    },
  });

  if (!targetUser) {
    notFound();
  }

  const fallback = (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBorder={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
        <div className="text-sm text-muted-foreground">
          DMを利用するにはアカウントが必要です。他のユーザーとメッセージをやり取りするには、アカウントを作成してログインしてください。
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
        <div className="fixed inset-x-0 top-12 bottom-20 flex flex-col">
          <DMChat targetUser={targetUser} />
        </div>
      </div>
    </ProtectedAuthGuard>
  );
}



















