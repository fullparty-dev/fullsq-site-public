"use client";

import { useAuthStore } from "@/lib/stores/authStore";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export default function MyProfileView() {
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.userData) ?? ({
    id: "tasuku",
    name: "たすく",
    avatarUrl: "/mock/avatar.png",
    bannerUrl: "/mock/banner.png",
    devices: ["PC"],
    createdAt: "2025-08-01T00:00:00Z",
    updatedAt: "2025-08-01T00:00:00Z",
    createdBy: "email",
    termsAcceptedAt: "2025-08-01T00:00:00Z",
    isFirstLoginComplete: true,
    inviteCode: "ABC123",
    gameProfile: {
      clipUrl: "/mock/clip.mp4",
      ingameId: { "Apex Legends": "tasuku123" },
      vcId: { "Discord": "tasuku_discord" },
    },
  } as const);

  if (!currentUser) {
    return <div className="p-4">ユーザー情報を取得できませんでした。</div>;
  }

  return (
    <div className="min-h-screen bg-white p-4">
      <div className="h-full relative flex flex-col">
        <div className="flex-1 overflow-y-auto max-h-full p-4 text-sm text-black">
          {/* アイコンとバナー */}
          <div className="relative mb-4">
            <img
              src={currentUser.bannerUrl ?? "/mock/banner.png"}
              alt="Banner"
              className="h-24 w-full object-cover rounded-t-md"
            />
            <Avatar className="w-16 h-16 border-2 border-white absolute left-4 -bottom-8">
              <img src={currentUser.avatarUrl ?? "/mock/avatar.png"} alt="Avatar" />
            </Avatar>
          </div>

          {/* 名前とひとこと */}
          <div className="mt-8 mb-2">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">{currentUser.name}</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/profile/edit")}
              >
                プロフィールを編集
              </Button>
            </div>
            <p className="text-gray-600 text-sm">よろしくお願いします！</p>
          </div>

          {/* サービスID + デバイス */}
          <div className="mb-4 flex justify-between items-start">
            <div>
              <p className="text-gray-500">ID</p>
              <p className="font-mono text-sm text-gray-700">@{currentUser.id}</p>
            </div>
            <div className="pl-4">
              <p className="text-gray-500">デバイス</p>
              <div className="text-sm space-x-1">
                {currentUser.devices?.map((d) => (
                  <img
                    key={d}
                    src={`/assets/icons/devices/${d}.png`}
                    alt={d}
                    className="inline w-5 h-5 mr-1"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* ベストクリップ */}
          <div className="mb-6">
            <p className="text-gray-500">マイクリップ</p>
            <div className="rounded overflow-hidden">
              <video
                controls
                className="w-full rounded border"
                src={String(currentUser.gameProfile?.clipUrl ?? "/mock/clip.mp4")}
              >
                お使いのブラウザは動画タグに対応していません。
              </video>
            </div>
          </div>

          <p className="text-xs text-gray-500 mb-2">
            ※ 以下の情報はパーティ結成時のみ他者に公開されます
          </p>
          <p className="text-xs text-gray-500 mb-2">・ゲームごとのID一覧</p>
          {Object.keys(currentUser.gameProfile?.ingameId as Record<string, string> ?? {}).map((title) => (
            <Card key={`ingame-${title}`} className="mb-4 p-4 shadow-sm flex justify-between items-center">
              <p className="font-semibold text-black">
                {title}: {(currentUser.gameProfile?.ingameId as Record<string, string>)?.[title]?.trim()}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/profile/edit")}
              >
                編集
              </Button>
            </Card>
          ))}

          <p className="text-xs text-gray-500 mb-2">・VCツールごとのID一覧</p>
          {Object.keys(currentUser.gameProfile?.vcId as Record<string, string> ?? {}).map((tool) => (
            <Card key={`vc-${tool}`} className="mb-4 p-4 shadow-sm flex justify-between items-center">
              <p className="font-semibold text-black">
                {tool}: {(currentUser.gameProfile?.vcId as Record<string, string>)?.[tool]?.trim()}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/profile/edit")}
              >
                編集
              </Button>
            </Card>
          ))}
        </div>
        <div className="h-28" />
      </div>
    </div>
  );
}