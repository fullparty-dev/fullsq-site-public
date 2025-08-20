"use client";

import type { User } from "@/types/schema";
import type { UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { ALL_GAMES, PROFILE_VC_TOOLS } from "@/lib/constants/masterData";

type MyProfileViewProps = {
  user: User;
  gameProfile?: UserGameProfile | null;
  isSelf?: boolean;
};

export default function MyProfileView({ user, gameProfile, isSelf }: MyProfileViewProps) {
  const router = useRouter();

  // 型安全なデフォルトのゲームプロフィール（表示用の空値）
  const fallbackGameProfile: UserGameProfile = {
    userId: user.id,
    ownedGames: [],
    ownedVcTools: [],
    isDiscordLinked: false,
    lastMatchedUserIds: [],
    hostedPartyCount: 0,
    joinedPartyCount: 0,
    reputationScore: 0,
    joinedPartyIds: [],
    updatedAt: new Date().toISOString(),
    gameIds: [],
    vcIds: [],
  };

  // 構造化データからIDを取得
  const ingameEntries = ALL_GAMES
    .map((g) => {
      const value = gameProfile?.gameIds?.find(item => item.gameId === g.id)?.value;
      
      return {
        short: g.short,
        name: g.name,
        value: value?.trim(),
      };
    })
    .filter((e) => !!e.value);

  const vcEntries = PROFILE_VC_TOOLS
    .map((t) => {
      const value = gameProfile?.vcIds?.find(item => item.vcToolId === t.id)?.value;
      
      return {
        name: t.name,
        value: value?.trim(),
      };
    })
    .filter((e) => !!e.value);

  return (
    <ProfileLayout user={user} userGameProfile={gameProfile ?? fallbackGameProfile} isSelf={!!isSelf}>
      <Card className="p-4 mt-4 space-y-2">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-muted-foreground">※ パーティ成立時のみ他者に公開されます</p>
          {isSelf && (
            <Button variant="outline" size="sm" onClick={() => router.push("/profile/edit/IDs")}> 
              <Pencil className="w-4 h-4" />
            </Button>
          )}
        </div>

        <p className="text-xs text-foreground mt-4 font-semibold">ゲームID</p>
        <Card className="p-3 bg-card-inner">
          {ingameEntries.length > 0 ? (
            ingameEntries.map((g) => (
              <div key={`ingame-${g.name}`} className="mb-1 flex items-center gap-1">
                <label className="text-xs font-semibold text-foreground w-20">{g.short}</label>
                <Card className="px-2 py-0.5 shadow-sm flex-1 bg-card-highlight">
                  <span className="font-mono text-xs text-foreground">{g.value}</span>
                </Card>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">未登録</p>
          )}
        </Card>

        <p className="text-xs text-foreground mt-4 font-semibold">VCツールID</p>
        <Card className="p-3 bg-card-inner">
          {vcEntries.length > 0 ? (
            vcEntries.map((t) => (
              <div key={`vc-${t.name}`} className="mb-1 flex items-center gap-1">
                <label className="text-xs font-semibold text-foreground w-20">{t.name}</label>
                <Card className="px-2 py-0.5 shadow-sm flex-1 bg-card-highlight">
                  <span className="font-mono text-xs text-foreground">{t.value}</span>
                </Card>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">未登録</p>
          )}
        </Card>
      </Card>
    </ProfileLayout>
  );
}