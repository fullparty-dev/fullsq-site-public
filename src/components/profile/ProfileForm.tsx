// プロフィール編集フォーム: ユーザー情報の取得・編集・保存（本番データ）
"use client";

import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, lazy, Suspense } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// 重いreact-image-cropライブラリを含むコンポーネントを動的インポート
const ImageCropModal = lazy(() => import("@/components/ui/image-crop-modal").then(m => ({ default: m.ImageCropModal })));
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { useGameMasterData } from '@/hooks/useGameMasterData';
import { getImageUrl } from "@/lib/constants/defaultImages";
import { uploadProfileImage, uploadProfileVideo } from "@/lib/storage";





const BIO_MAX_LINES = 4;
const BIO_MAX_LENGTH = 150;

const enforceBioConstraints = (value: string) => {
  if (!value) return "";
  const normalized = value.replace(/\r\n/g, "\n");
  const limitedLines = normalized.split("\n").slice(0, BIO_MAX_LINES);
  let processed = limitedLines.join("\n");

  if (processed.length > BIO_MAX_LENGTH) {
    processed = processed.slice(0, BIO_MAX_LENGTH);
  }

  return processed;
};

export default function ProfileForm() {
  const router = useRouter();
  const { user, userData, updateProfile, fetchUserData } = useAuth();
  const toast = useToast();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [device, setDevice] = useState<string | undefined>(undefined);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [clipUrl, setClipUrl] = useState("");

  const { data: masterData } = useGameMasterData();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // 画像クロップ用の状態
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [cropType, setCropType] = useState<'avatar' | 'banner'>('avatar');

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const clipInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // ユーザーデータが読み込まれたら初期化
    if (userData) {
      setName(userData.name || "");
      setBio(enforceBioConstraints(userData.bio || ""));
      // 既存データが配列の場合、最初の要素を取得（マイグレーション前のデータ対応）
      const userDevice = userData.userDevice;
      if (Array.isArray(userDevice)) {
        setDevice(userDevice.length > 0 ? userDevice[0] : undefined);
      } else {
        setDevice(userDevice || undefined);
      }
      setAvatarUrl(userData.avatarUrl || "");
      setBannerUrl(userData.bannerUrl || "");
      setClipUrl(userData.clipUrl || "");
    }
    setLoading(false);
  }, [userData]);

  // 画像選択時の処理
  const handleImageSelect = (file: File, type: 'avatar' | 'banner') => {
    setSelectedImageFile(file);
    setCropType(type);
    setCropModalOpen(true);
  };

  // クロップ完了時の処理
  const handleCropComplete = (croppedImageUrl: string) => {
    if (cropType === 'avatar') {
      setAvatarUrl(croppedImageUrl);
    } else {
      setBannerUrl(croppedImageUrl);
    }
    setCropModalOpen(false);
    setSelectedImageFile(null);
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // プロフィール更新はDBに記録されるため、GA4イベント追跡は不要

    setSaving(true);

    try {

      // blob URLを実際のURLに変換
      let finalAvatarUrl = avatarUrl;
      let finalBannerUrl = bannerUrl;
      let finalClipUrl = clipUrl;

      // blob URLの場合はアップロード処理を実行
      if (avatarUrl?.startsWith('blob:')) {
        const result = await uploadProfileImage(avatarUrl, 'avatar');
        if (result.success && result.url) {
          finalAvatarUrl = result.url;
        } else {
          toast.error('アバターのアップロードに失敗しました', result.error);
          setSaving(false);
          return; // アップロード失敗時は処理を中断
        }
      }
      
      if (bannerUrl?.startsWith('blob:')) {
        const result = await uploadProfileImage(bannerUrl, 'banner');
        if (result.success && result.url) {
          finalBannerUrl = result.url;
        } else {
          toast.error('バナーのアップロードに失敗しました', result.error);
          setSaving(false);
          return; // アップロード失敗時は処理を中断
        }
      }
      
      if (clipUrl?.startsWith('blob:')) {
        const result = await uploadProfileVideo(clipUrl);
        if (result.success && result.url) {
          finalClipUrl = result.url;
        } else {
          toast.error('クリップのアップロードに失敗しました', result.error);
          setSaving(false);
          return; // アップロード失敗時は処理を中断
        }
      }

      const normalizedBio = enforceBioConstraints(bio);

      const profileData = {
        name: (name || "").trim(),
        ...(bio !== undefined ? { bio: normalizedBio } : {}),
        ...(device && device !== "none" ? { userDevice: device } : {}),
        ...(finalAvatarUrl ? { avatarUrl: finalAvatarUrl } : {}),
        ...(finalBannerUrl ? { bannerUrl: finalBannerUrl } : {}),
        ...(finalClipUrl ? { clipUrl: finalClipUrl } : {}),
      };
      
      const updateError = await updateProfile(profileData);

      if (updateError) {
        throw new Error(updateError.message);
      }

      // 保存後にユーザーデータを再取得して状態を更新
      await fetchUserData();

      toast.success("保存しました");
      // 必要ならマイページへ戻す: router.push("/profile/me");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "保存に失敗しました";
      toast.error("保存に失敗しました", msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 bg-background">
        <LoadingSpinner text="読み込み中..." size="sm" />
      </div>
    );
  }

  return (
    <div className="p-4 bg-background">
      <div className="fixed top-0 left-0 w-full bg-card border-b border-border z-10">
        <div className="max-w-2xl mx-auto px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <button onClick={() => router.back()} className="text-muted-foreground hover:text-foreground">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-semibold text-foreground">プロフィール編集</h2>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              form="profile-form"
              size="sm"
              variant="default"
              disabled={saving}
            >
              {saving ? "保存中..." : "保存"}
            </Button>
          </div>
        </div>
      </div>

      <form id="profile-form" onSubmit={handleSubmit} className="space-y-1 pt-16">
        <div className="flex gap-4 mb-4">
          <div className="bg-card border border-border rounded p-4 flex flex-col items-center gap-2 w-[96px]">
            <p className="text-xs font-bold text-muted-foreground">アイコン</p>
            <div className="flex flex-col items-center">
                              <Button
                  type="button"
                  size="sm"
                  variant="default"
                  className="px-2 py-[3px] text-xs"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  変更
                </Button>
              <div className="relative w-16 h-16 mt-2">
                <Avatar className="w-16 h-16 border-2 border-[hsl(var(--ui-white))]">
                  <Image 
                    src={getImageUrl(avatarUrl, 'AVATAR')} 
                    alt="Avatar" 
                    fill 
                    sizes="64px"
                    className="object-cover object-center rounded-full"
                    unoptimized
                  />
                </Avatar>
                <input
                  type="file"
                  accept="image/*"
                  ref={avatarInputRef}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleImageSelect(file, 'avatar');
                    }
                  }}
                />
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded p-4 space-y-2 flex-1">
            <div className="flex justify-between items-center">
              <p className="text-xs font-bold text-muted-foreground">バナー</p>
                              <Button
                  type="button"
                  size="sm"
                  variant="default"
                  className="px-2 py-[3px] text-xs"
                  onClick={() => bannerInputRef.current?.click()}
                >
                  変更
                </Button>
            </div>
            <div className="relative flex-1 aspect-[3/1] rounded overflow-hidden">
              <div className="relative w-full h-full">
                <Image
                  src={getImageUrl(bannerUrl, 'BANNER')}
                  alt="Banner"
                  fill
                  className="object-cover object-center rounded-md"
                  unoptimized
                />
              </div>
              <input
                type="file"
                accept="image/*"
                ref={bannerInputRef}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleImageSelect(file, 'banner');
                  }
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-between items-start bg-card border border-border rounded p-3">
          <label className="text-xs font-medium text-foreground w-24 pt-1">ゲーム環境</label>
          <div className="w-full">
            <Select
              value={device || "none"}
              onValueChange={(value) => setDevice(value === "none" ? undefined : value)}
            >
              <SelectTrigger className="w-full text-xs sm:text-sm">
                <SelectValue placeholder="デバイスを選択">
                  {device && masterData?.devices ? (
                    (() => {
                      const selectedDevice = masterData.devices.find(d => d.id === device);
                      return selectedDevice ? (
                        <div className="flex items-center gap-2">
                          <Image
                            src={selectedDevice.iconUrl}
                            alt={selectedDevice.name}
                            width={16}
                            height={16}
                            className="h-4 w-4"
                          />
                          <span>{selectedDevice.name}</span>
                        </div>
                      ) : (
                        device
                      );
                    })()
                  ) : null}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">未選択</SelectItem>
                {masterData?.devices.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    <div className="flex items-center gap-2">
                  <Image
                        src={d.iconUrl}
                        alt={d.name}
                    width={16}
                    height={16}
                        className="h-4 w-4"
                  />
                      <span>{d.name}</span>
                </div>
                  </SelectItem>
            ))}
              </SelectContent>
            </Select>
          </div>
        </div>



        <div className="flex justify-between items-start bg-card border border-border rounded p-3">
          <label className="text-[11px] sm:text-xs font-medium text-foreground w-24 pt-1">名前</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-border rounded px-2 py-1 text-foreground text-xs sm:text-sm bg-background"
          />
        </div>

        <div className="bg-card border border-border rounded p-3 space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-[11px] sm:text-xs font-medium text-foreground">自己紹介</label>
            <span className="text-[10px] text-muted-foreground">{bio.length}/{BIO_MAX_LENGTH}字</span>
          </div>
          <Textarea
            value={bio}
            onChange={(e) => setBio(enforceBioConstraints(e.target.value))}
            placeholder="自分をアピールしよう"
            rows={BIO_MAX_LINES}
            maxLength={BIO_MAX_LENGTH}
            className="text-xs sm:text-sm bg-background resize-none"
          />
        </div>

        <div className="flex flex-col bg-card border border-border rounded p-3">
          <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-medium text-foreground">マイクリップ</label>
                          <Button
                type="button"
                size="sm"
                variant="default"
                className="px-2 py-[3px] text-xs"
                onClick={() => clipInputRef.current?.click()}
              >
                変更
              </Button>
          </div>
          <div className="w-full">
            <video controls className="w-full rounded border border-border" src={clipUrl || undefined}>
              お使いのブラウザは動画タグに対応していません。
            </video>
            <input
              type="file"
              accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-msvideo,video/x-matroska,video/mp2t,video/3gpp,video/x-flv,video/x-ms-wmv,video/hevc,video/x-hevc"
              ref={clipInputRef}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const url = URL.createObjectURL(file);
                  setClipUrl(url);
                }
              }}
            />
          </div>
        </div>
        {/* 削除: 末尾の保存ボタン。ヘッダーの保存を使う */}
      </form>
      
      {/* 画像クロップモーダル */}
      <Suspense fallback={null}>
        <ImageCropModal
          isOpen={cropModalOpen}
          onClose={() => setCropModalOpen(false)}
          onCrop={handleCropComplete}
          imageFile={selectedImageFile}
          aspectRatio={cropType === 'avatar' ? 1 : 16/9}
        />
      </Suspense>
    </div>
  );
}