"use client";

import type { User, UserGameProfile } from "@/types/schema";
import { useAuthStore } from "@/lib/stores/authStore";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import React from "react";

type ProfileLayoutProps = {
  user: User;
  userGameProfile: UserGameProfile;
  children?: React.ReactNode;
};

export function ProfileLayout({ user, userGameProfile }: ProfileLayoutProps) {
  const router = useRouter();
  const authUser = useAuthStore((state) => state.user);
  const isSelf = authUser?.id === user.id;

  if (!user || !userGameProfile) {
    return <div className="p-4">ユーザー情報を取得できませんでした。</div>;
  }

  return (
    <div className="min-h-screen bg-white p-4">
      <div className="h-full relative flex flex-col">
        <div className="flex-1 overflow-y-auto max-h-full p-4 text-sm text-black">
          {/* アイコンとバナー */}
          <div className="relative mb-4">
            <img
              src={user.bannerUrl ?? "/mock/banner.png"}
              alt="Banner"
              className="w-full h-[100px] object-cover object-center rounded-t-md"
            />
            <Avatar className="w-16 h-16 border-2 border-white absolute left-4 -bottom-8">
              <img src={user.avatarUrl ?? "/mock/avatar.png"} alt="Avatar" />
            </Avatar>
          </div>

          {/* 名前とひとこと */}
          <div className="mt-8 mb-2">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">{user.name}</h2>
              {isSelf && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/profile/edit")}
                >
                  プロフィールを編集
                </Button>
              )}
            </div>
            <p className="text-gray-600 text-sm">{user.bio ?? "よろしくお願いします！"}</p>
          </div>

          {/* サービスID + デバイス */}
          <div className="mb-4 flex justify-between items-start">
            <div>
              <p className="text-gray-500">ID</p>
              <p className="font-mono text-sm text-gray-700">@{user.id}</p>
            </div>
            <div className="pl-4">
              <p className="text-gray-500">デバイス</p>
              <div className="text-sm space-x-1">
                {user.devices?.map((d) => (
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

          {/* クリップ */}
          <div className="mb-6">
            <p className="text-gray-500">マイクリップ</p>
            {user.clipUrl && user.clipUrl.trim() !== "" ? (
              <div className="rounded overflow-hidden">
                <video controls className="w-full rounded border" src={user.clipUrl}>
                  お使いのブラウザは動画タグに対応していません。
                </video>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">
                {isSelf
                  ? "動画がありません（プロフィール編集から追加できます）"
                  : "動画が未登録です"}
              </p>
            )}
          </div>

          {/* ここからID一覧 */}
          <p className="text-xs text-gray-500 mb-2">
            ※ 以下の情報はパーティ結成時のみ他者に公開されます
          </p>
          <p className="text-xs text-gray-500 mb-2">・ゲームごとのID一覧</p>
          {Object.keys(userGameProfile.ingameId ?? {}).map((title) => (
            <Card key={`ingame-${title}`} className="mb-4 p-4 shadow-sm flex justify-between items-center">
              <p className="font-semibold text-black">
                {title}: {userGameProfile.ingameId?.[title]?.trim()}
              </p>
              {isSelf && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/profile/edit")}
                >
                  編集
                </Button>
              )}
            </Card>
          ))}

          <p className="text-xs text-gray-500 mb-2">・VCツールごとのID一覧</p>
          {Object.keys(userGameProfile.vcId ?? {}).map((tool) => (
            <Card key={`vc-${tool}`} className="mb-4 p-4 shadow-sm flex justify-between items-center">
              <p className="font-semibold text-black">
                {tool}: {userGameProfile.vcId?.[tool]?.trim()}
              </p>
              {isSelf && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/profile/edit")}
                >
                  編集
                </Button>
              )}
            </Card>
          ))}
        </div>
        <div className="h-28" />
      </div>
    </div>
  );
}