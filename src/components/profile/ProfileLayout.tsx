"use client";

import type { User, UserGameProfile } from "@/types/schema";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import React from "react";
import { UserPlus, Mail, UserRoundPen } from "lucide-react";
import Image from "next/image";
import { getImageUrl } from "@/lib/constants/defaultImages";

type ProfileLayoutProps = {
  user: User;
  userGameProfile?: UserGameProfile | null;
  isSelf?: boolean;
  children?: React.ReactNode;
};

export function ProfileLayout({ user, isSelf, children }: ProfileLayoutProps) {
  const router = useRouter();

  if (!user) {
    return <div className="p-4">ユーザー情報を取得できませんでした。</div>;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="h-full relative flex flex-col">
        <div className="flex-1 overflow-y-auto max-h-full text-sm text-black">
          {/* アイコンとバナー */}
          <div className="relative mb-4">
            <div className="w-full h-[100px] overflow-hidden rounded-t-md relative">
              <Image
                src={getImageUrl(user.bannerUrl, 'BANNER')}
                alt="Banner"
                fill
                className="object-cover object-center"
                unoptimized
              />
            </div>
            <Avatar className="w-16 h-16 border-2 border-white absolute left-4 -bottom-8">
              <Image
                src={getImageUrl(user.avatarUrl, 'AVATAR')}
                alt="Avatar"
                fill
                className="object-cover object-center rounded-full"
                unoptimized
              />
            </Avatar>
          </div>

          {/* 名前とひとこと */}
          <div className="mt-8 mb-2">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-semibold">{user.name}</h2>
                <p className="font-mono text-sm text-gray-500">@{user.displayID ?? user.id}</p>
              </div>
              <div className="flex gap-2">
                {isSelf ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push("/profile/edit")}
                  >
                    <UserRoundPen className="w-5 h-5" />
                  </Button>
                ) : (
                  <>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push("/friends")}
                    >
                      <UserPlus className="w-5 h-5" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push("/dm")}
                    >
                      <Mail className="w-5 h-5" />
                    </Button>
                  </>
                )}
              </div>
            </div>
            {user.bio && (
              <p className="text-gray-600 text-sm whitespace-pre-wrap break-words">
                {user.bio}
              </p>
            )}
          </div>

          {/* サービスID + デバイス */}
          <div className="mt-4 mb-4">
            <div className="flex items-center gap-2">
              <p className="text-gray-500 shrink-0">デバイス</p>
              <div className="flex items-center gap-1">
                {user.devices?.map((d) => (
                  <Image
                    key={d}
                    src={`/assets/icons/devices/${d}.png`}
                    alt={d}
                    width={20}
                    height={20}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* クリップ */}
          <div className="mb-6">
            <p className="text-gray-500">マイクリップ</p>
            {user.clipUrl?.trim() ? (
              <div className="rounded overflow-hidden">
                <video controls className="w-full rounded" src={user.clipUrl}>
                  お使いのブラウザは動画タグに対応していません。
                </video>
              </div>
            ) : (
              <div className="text-gray-400 text-sm space-y-1">
                {isSelf ? (
                  <>
                    <p>あなたのプレイ映像や音声をアップロードして、</p>
                    <p>他のプレイヤーに自身をアピールしましょう！</p>
                    <p className="text-xs text-gray-500 mt-2">（プロフィール編集から追加できます）</p>
                  </>
                ) : (
                  <p>動画が未登録です</p>
                )}
              </div>
            )}
          </div>

          {children}
        </div>
        <div className="h-28" />
      </div>
    </div>
  );
}
