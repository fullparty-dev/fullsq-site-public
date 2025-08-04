"use client";

import type { User } from "@/types/schema";
import type { UserGameProfile } from "@/types/schema";

interface ProfileIDCardsProps {
  gameProfile: UserGameProfile;
}

import { useAuthStore } from "@/lib/stores/authStore";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { mockUsers, mockUserGameProfiles } from "@/lib/mock/users";

export default function ProfileIDCards({ gameProfile }: ProfileIDCardsProps) {
  const router = useRouter();
  const currentUser: User = useAuthStore((state) => state.userData) ?? mockUsers[0];

  if (!currentUser || !gameProfile) {
    return <div className="p-4">ユーザー情報を取得できませんでした。</div>;
  }

  return (
    <div className="min-h-screen bg-white p-4">
      <div className="h-full relative flex flex-col">
        <div className="flex-1 overflow-y-auto max-h-full p-4 text-sm text-black">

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

          <p className="text-xs text-gray-500 mb-2">
            ※ 以下の情報はパーティ結成時のみ他者に公開されます
          </p>
          <p className="text-xs text-gray-500 mb-2">・ゲームごとのID一覧</p>
          {Object.keys(gameProfile.ingameId ?? {}).map((title) => (
            <Card key={`ingame-${title}`} className="mb-4 p-4 shadow-sm flex justify-between items-center">
              <p className="font-semibold text-black">
                {title}: {gameProfile.ingameId?.[title]?.trim()}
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
          {Object.keys(gameProfile.vcId ?? {}).map((tool) => (
            <Card key={`vc-${tool}`} className="mb-4 p-4 shadow-sm flex justify-between items-center">
              <p className="font-semibold text-black">
                {tool}: {gameProfile.vcId?.[tool]?.trim()}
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