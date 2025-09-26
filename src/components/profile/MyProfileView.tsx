"use client";

import { useEffect, useState } from "react";
import type { User } from "@/types/schema";
import type { UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { useMasterData } from "@/hooks/useMasterData";

type MyProfileViewProps = {
  user: User;
  gameProfile?: UserGameProfile | null;
  isSelf?: boolean;
};

export default function MyProfileView({ user, gameProfile, isSelf }: MyProfileViewProps) {
  const router = useRouter();
  const [currentGameProfile, setCurrentGameProfile] = useState(gameProfile);
  const { data: masterData, loading: masterDataLoading } = useMasterData();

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

  // gameProfileが変更されたときに状態を更新
  useEffect(() => {
    setCurrentGameProfile(gameProfile);
  }, [gameProfile]);

  // ローディング状態
  if (masterDataLoading) {
    return (
      <div className="p-4">
        <p className="text-sm text-muted-foreground">読み込み中...</p>
      </div>
    );
  }

  if (!masterData) {
    return (
      <div className="p-4">
        <p className="text-sm text-destructive">マスターデータの読み込みに失敗しました</p>
      </div>
    );
  }

  // 構造化データからIDを取得
  const ingameEntries = masterData.games
    .map((g) => {
      const value = currentGameProfile?.gameIds?.find(item => item.gameId === g.id)?.value;
      
      return {
        short: g.short,
        name: g.name,
        value: value?.trim(),
      };
    })
    .filter((e) => !!e.value);

  const vcEntries = masterData.vcTools
    .filter(t => !['in_game', 'none'].includes(t.id)) // プロフィール用にフィルター
    .map((t) => {
      const value = currentGameProfile?.vcIds?.find(item => item.vcToolId === t.id)?.value;
      
      return {
        name: t.name,
        value: value?.trim(),
      };
    })
    .filter((e) => !!e.value);

  return (
    <ProfileLayout user={user} userGameProfile={currentGameProfile ?? fallbackGameProfile} isSelf={!!isSelf}>
      <Card className="p-4 mt-4 space-y-2">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-muted-foreground">※ パーティ成立時のみ他者に公開されます</p>
          {isSelf && (
            <Button variant="default" size="sm" onClick={() => router.push("/profile/edit/IDs")}> 
              <Pencil className="w-4 h-4" />
            </Button>
          )}
        </div>

        <div className="bg-card border rounded-lg p-4 mt-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-secondary rounded-full"></span>
            ゲームID
          </h3>
          {ingameEntries.length > 0 ? (
            ingameEntries.map((g) => (
              <div key={`ingame-${g.name}`} className="mb-2 flex items-center gap-2">
                <label className="text-xs font-semibold text-foreground w-20">{g.short}</label>
                <Card className="px-2 py-1 shadow-sm flex-1 bg-card-highlight">
                  <span className="font-mono text-xs text-foreground">{g.value}</span>
                </Card>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">未登録</p>
          )}
        </div>

        <div className="bg-card border rounded-lg p-4 mt-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-secondary rounded-full"></span>
            VCツールID
          </h3>
          {vcEntries.length > 0 ? (
            vcEntries.map((t) => (
              <div key={`vc-${t.name}`} className="mb-2 flex items-center gap-2">
                <label className="text-xs font-semibold text-foreground w-20">{t.name}</label>
                <Card className="px-2 py-1 shadow-sm flex-1 bg-card-highlight">
                  <span className="font-mono text-xs text-foreground">{t.value}</span>
                </Card>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">未登録</p>
          )}
        </div>
      </Card>
    </ProfileLayout>
  );
}