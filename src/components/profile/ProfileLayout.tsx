"use client";

import { MailPlus, UserRoundPen, FlaskConical } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React from "react";

import { Avatar } from "@/components/ui/avatar";
import type { User, UserGameProfile } from "@prisma/client";

import { Button } from "@/components/ui/button";

import { getImageUrl } from "@/lib/constants/defaultImages";
import { useGameMasterData } from '@/hooks/useGameMasterData';

type UserWithFlags = User & {
  account?: {
    specialFlags?: string[];
  } | null;
};

const BIO_MAX_LINES = 4;
const BIO_MAX_LENGTH = 150;

const clampBioForDisplay = (bio?: string | null) => {
  if (!bio) return "";
  const normalized = bio.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const limitedLines = lines.slice(0, BIO_MAX_LINES);
  let result = limitedLines.join("\n");
  let wasTruncated = lines.length > BIO_MAX_LINES;

  if (result.length > BIO_MAX_LENGTH) {
    result = result.slice(0, BIO_MAX_LENGTH);
    wasTruncated = true;
  } else if (normalized.length > result.length) {
    wasTruncated = true;
  }

  if (wasTruncated) {
    const trimmed = result.replace(/\s+$/g, "");
    return `${trimmed}…`;
  }

  return result;
};

type ProfileLayoutProps = {
  user: UserWithFlags;
  userGameProfile?: UserGameProfile | null;
  isSelf?: boolean;
  children?: React.ReactNode;
};

export function ProfileLayout({ user, isSelf, children }: ProfileLayoutProps) {
  const router = useRouter();
  const { data: masterData } = useGameMasterData();

  if (!user) {
    return <div className="p-4">ユーザー情報を取得できませんでした。</div>;
  }

  const specialFlags = user.account?.specialFlags ?? [];
  const isBetaTester = specialFlags.includes("beta_tester");

  // デバイス情報を取得（マスターデータから正式な名前とアイコンを取得）
  const getDeviceInfo = (deviceId: string | null | undefined) => {
    // 静的ファイルから直接取得されるため、常に利用可能
    if (!deviceId || !masterData.devices) return null;
    const device = masterData.devices.find(d => d.id === deviceId);
    if (device) {
      return {
        name: device.name,
        iconUrl: device.iconUrl,
      };
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="h-full relative flex flex-col">
        <div className="flex-1 overflow-y-auto max-h-full text-sm text-foreground">
          {/* アイコンとバナー */}
          <div className="relative mb-4">
            <div className="w-full aspect-[3/1] overflow-hidden rounded-t-md relative">
              <Image
                src={getImageUrl(user.bannerUrl, 'BANNER')}
                alt="Banner"
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover object-center"
                priority={false}
                loading="lazy"
              />
            </div>
            <Avatar className="w-16 h-16 border-2 border-[hsl(var(--ui-white))] absolute left-4 -bottom-8">
              <Image
                src={getImageUrl(user.avatarUrl, 'AVATAR')}
                alt="Avatar"
                fill
                sizes="64px"
                className="object-cover object-center rounded-full"
                priority={true}
                loading="eager"
              />
            </Avatar>
            {/* βテスターバッジ（バナー下・プロフィールエリアにまたがる位置） */}
            {isBetaTester && (
              <div className="absolute inset-x-0 -bottom-8 flex justify-center">
                <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-amber-900/60 px-3 py-1 text-[11px] text-amber-200 backdrop-blur-[2px]">
                  <FlaskConical className="h-3 w-3 text-amber-300" />
                  <span className="font-medium tracking-wide">βテスター</span>
                </div>
              </div>
            )}
          </div>

          {/* 名前とひとこと */}
          <div className="mt-8 mb-2">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-semibold">{user.name}</h2>
                <p className="font-mono text-sm text-muted-foreground">@{user.displayID ?? user.id}</p>
              </div>
              <div className="flex gap-2">
                {isSelf ? (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => router.push("/profile/edit")}
                  >
                    <UserRoundPen className="w-5 h-5" />
                  </Button>
                ) : (
                  <Button 
                    variant="default" 
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      router.push(`/dm/${user.displayID}`);
                    }}
                  >
                    <MailPlus className="w-5 h-5" />
                  </Button>
                )}
              </div>
            </div>
            {user.bio && (
              <p className="text-muted-foreground text-xs sm:text-sm whitespace-pre-line break-words mt-2">
                {clampBioForDisplay(user.bio)}
              </p>
            )}
          </div>

          {/* サービスID + デバイス */}
          {user.userDevice && (
          <div className="mt-4 mb-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm text-foreground flex items-center gap-2">
                <span className="w-1 h-4 bg-secondary rounded-full"></span>
                  ゲーム環境
              </h3>
                <div className="flex items-center gap-2">
                  {/* 既存データが配列の場合、最初の要素を表示（マイグレーション前のデータ対応） */}
                  {(() => {
                    const deviceId = Array.isArray(user.userDevice) 
                      ? (user.userDevice.length > 0 ? user.userDevice[0] : null)
                      : user.userDevice;
                    const deviceInfo = getDeviceInfo(deviceId);
                    
                    if (!deviceInfo) return null;
                    
                    return (
                      <>
                  <Image
                          src={deviceInfo.iconUrl}
                          alt={deviceInfo.name}
                    width={20}
                    height={20}
                  />
                        <span className="text-sm text-foreground">{deviceInfo.name}</span>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* クリップ */}
          <div className="mb-6">
            <h3 className="text-sm text-foreground mb-2 flex items-center gap-2">
              <span className="w-1 h-4 bg-secondary rounded-full"></span>
              マイクリップ
            </h3>
            {user.clipUrl?.trim() ? (
              <div className="rounded overflow-hidden">
                <video controls className="w-full rounded" src={user.clipUrl}>
                  お使いのブラウザは動画タグに対応していません。
                </video>
              </div>
            ) : (
              <div className="text-muted-foreground text-sm space-y-1">
                {isSelf ? (
                  <>
                    <p>あなたのプレイ映像や音声をアップロードして、</p>
                    <p>他のプレイヤーに自身をアピールしましょう！</p>
                    <p className="text-xs text-muted-foreground mt-2">（プロフィール編集から追加できます）</p>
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
