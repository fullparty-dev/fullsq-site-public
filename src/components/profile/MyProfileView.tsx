"use client";

import type { User } from "@/types/schema";
import type { UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { ALL_GAMES, ALL_VC_TOOLS } from "@/lib/constants/masterData";

type MyProfileViewProps = {
  user: User;
  gameProfile: UserGameProfile;
  isSelf: boolean;
};

export default function MyProfileView({ user, gameProfile, isSelf }: MyProfileViewProps) {
  const router = useRouter();

  return (
    <ProfileLayout user={user} userGameProfile={gameProfile} isSelf={isSelf}>
      <Card className="p-4 mt-4 space-y-2">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-gray-500">
            ※ パーティ結成時のみ他者に公開されます
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/profile/edit/IDs")}
          >
            <Pencil className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-gray-700 mt-4 font-semibold">ゲームID</p>
        <Card className="p-3">
          {ALL_GAMES.filter(g => gameProfile.ingameId?.[g.name]).map((g) => (
            <div key={`ingame-${g.name}`} className="mb-1 flex items-center gap-1">
              <label className="text-xs font-semibold text-gray-900 w-20">{g.short}</label>
              <Card className="px-2 py-0.5 shadow-sm flex-1">
                <span className="font-mono text-xs text-black">
                  {gameProfile.ingameId?.[g.name]?.trim()}
                </span>
              </Card>
            </div>
          ))}
        </Card>

        <p className="text-xs text-gray-700 mt-4 font-semibold">VCツールID</p>
        <Card className="p-3">
          {ALL_VC_TOOLS.filter(t => gameProfile.vcId?.[t.name]).map((t) => (
            <div key={`vc-${t.name}`} className="mb-1 flex items-center gap-1">
              <label className="text-xs font-semibold text-gray-900 w-20">{t.name}</label>
              <Card className="px-2 py-0.5 shadow-sm flex-1">
                <span className="font-mono text-xs text-black">
                  {gameProfile.vcId?.[t.name]?.trim()}
                </span>
              </Card>
            </div>
          ))}
        </Card>
      </Card>
    </ProfileLayout>
  );
}