"use client";

import type { User } from "@/types/schema";
import type { UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

type MyProfileViewProps = {
  user: User;
  gameProfile: UserGameProfile;
  isSelf: boolean;
};

export default function MyProfileView({ user, gameProfile, isSelf }: MyProfileViewProps) {
  const router = useRouter();

  return (
    <ProfileLayout user={user} userGameProfile={gameProfile} isSelf={true}>
      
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
    </ProfileLayout>
  );
}