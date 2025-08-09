"use client";

import type { User, UserGameProfile } from "@/types/schema";
import { ProfileLayout } from "@/components/profile/ProfileLayout";
import { Card } from "@/components/ui/card";
import { ALL_GAMES, ALL_VC_TOOLS } from "@/lib/constants/masterData";

type Props = {
  user: User;
  gameProfile?: UserGameProfile | null;
  isSelf?: boolean;
};

export default function UserProfileView({ user, gameProfile, isSelf = false }: Props) {
  if (!user) {
    return <div className="p-4">プロフィールが見つかりません。</div>;
  }

  // 型安全なデフォルトのゲームプロフィール（表示用の空値）
  const fallbackGameProfile: UserGameProfile = {
    userId: user.id,
    ingameId: {},
    vcId: {},
    ownedGames: [],
    ownedVcTools: [],
    isDiscordLinked: false,
    lastMatchedUserIds: [],
    hostedPartyCount: 0,
    joinedPartyCount: 0,
    reputationScore: 0,
    joinedPartyIds: [],
    updatedAt: new Date().toISOString(),
  };

  const ingameEntries = ALL_GAMES
    .map((g) => ({ short: g.short, name: g.name, value: gameProfile?.ingameId?.[g.name]?.trim() }))
    .filter((e) => !!e.value);

  const vcEntries = ALL_VC_TOOLS
    .map((t) => ({ name: t.name, value: gameProfile?.vcId?.[t.name]?.trim() }))
    .filter((e) => !!e.value);

  return (
    <div className="min-h-screen bg-white">
      <ProfileLayout user={user} userGameProfile={gameProfile ?? fallbackGameProfile} isSelf={isSelf}>
        <Card className="p-4 mt-4 space-y-2">
          <p className="text-xs text-gray-500 mb-2">※ パーティ結成時のみ他者に公開されます</p>

          <p className="text-xs text-gray-700 mt-2 font-semibold">ゲームID{isSelf ? '' : '（非公開）'}</p>
          <Card className="p-3">
            {ingameEntries.length > 0 ? (
              ingameEntries.map((g) => (
                <div key={`ingame-${g.name}`} className="mb-1 flex items-center gap-1">
                  <label className="text-xs font-semibold text-gray-900 w-20">{g.short}</label>
                  <Card className="px-2 py-0.5 shadow-sm flex-1">
                    <span className="font-mono text-xs text-black">{isSelf ? g.value : '非公開'}</span>
                  </Card>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500">未登録</p>
            )}
          </Card>

          <p className="text-xs text-gray-700 mt-4 font-semibold">VCツールID{isSelf ? '' : '（非公開）'}</p>
          <Card className="p-3">
            {vcEntries.length > 0 ? (
              vcEntries.map((t) => (
                <div key={`vc-${t.name}`} className="mb-1 flex items-center gap-1">
                  <label className="text-xs font-semibold text-gray-900 w-20">{t.name}</label>
                  <Card className="px-2 py-0.5 shadow-sm flex-1">
                    <span className="font-mono text-xs text-black">{isSelf ? t.value : '非公開'}</span>
                  </Card>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500">未登録</p>
            )}
          </Card>
        </Card>
      </ProfileLayout>
    </div>
  );
}
