// プロフィール編集フォーム: ユーザー情報の取得・編集・保存（本番データ）
"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { getImageUrl } from "@/lib/constants/defaultImages";
import { uploadProfileImage, uploadProfileVideo } from "@/lib/storage";

// 未使用の型定義をコメントアウト
/*
type ProfileRow = {
  id: string;
  display_id: string | null;
  name: string | null;
  bio: string | null;
  devices: string[] | null;
  avatar_url: string | null;
  banner_url: string | null;
  clip_url: string | null;
  updated_at?: string | null;
};

type ProfileUpdate = {
  display_id: string;
  name: string;
  bio: string | null;
  devices: string[];
  avatar_url: string | null;
  banner_url: string | null;
  clip_url: string | null;
  updated_at: string;
};
*/

// displayID バリデーション（小文字化前提でOK）
const DISPLAY_ID_REGEX = /^[a-z0-9._]{3,20}$/;
const RESERVED = new Set(["me", "settings", "admin"]);

export default function ProfileForm() {
  const router = useRouter();
  const { user, userData, updateProfile } = useAuth();
  const toast = useToast();

  const [displayId, setDisplayId] = useState(""); // サービスID（displayID）
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [devices, setDevices] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [clipUrl, setClipUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const clipInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // ユーザーデータが読み込まれたら初期化
    if (userData) {
      setDisplayId(userData.displayID || "");
      setName(userData.name || "");
      setBio(userData.bio || "");
      setDevices(userData.devices || []);
      setAvatarUrl(userData.avatarUrl || "");
      setBannerUrl(userData.bannerUrl || "");
      setClipUrl(userData.clipUrl || "");
    }
    setLoading(false);
  }, [userData]);

  const toggleDevice = (device: string) => {
    setDevices((prev) =>
      prev.includes(device) ? prev.filter((d) => d !== device) : [...prev, device]
    );
  };

  // 未使用の関数をコメントアウト
  // const normalizeForSave = (url: string) => {
  //   if (!url) return null;
  //   if (url.startsWith("blob:")) return null; // その場プレビューは保存しない
  //   return url;
  // };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);

    try {
      // displayID を小文字正規化 & バリデーション
      const raw = (displayId || "").trim();
      const lc = raw.toLowerCase();
      if (!DISPLAY_ID_REGEX.test(lc) || RESERVED.has(lc)) {
        throw new Error("サービスIDの形式が正しくありません。");
      }

      // 一意チェック（自分以外に同一display_idが無いこと）
      const response = await fetch(`/api/user/displayid/check?id=${encodeURIComponent(lc)}&currentUserId=${user.id}`);
      const data = await response.json();
      
      if (response.ok && !data.available) {
        throw new Error("このサービスIDは既に使用されています。");
      }

      // blob URLを実際のURLに変換
      let finalAvatarUrl = avatarUrl;
      let finalBannerUrl = bannerUrl;
      let finalClipUrl = clipUrl;

      // blob URLの場合はアップロード処理を実行
      if (avatarUrl?.startsWith('blob:')) {
        console.log('📸 Uploading avatar...');
        const result = await uploadProfileImage(avatarUrl, 'avatar');
        if (result.success && result.url) {
          finalAvatarUrl = result.url;
          console.log('✅ Avatar uploaded:', result.url);
        } else {
          console.error('❌ Avatar upload failed:', result.error);
          toast.error('アバターのアップロードに失敗しました', result.error);
        }
      }
      
      if (bannerUrl?.startsWith('blob:')) {
        console.log('📸 Uploading banner...');
        const result = await uploadProfileImage(bannerUrl, 'banner');
        if (result.success && result.url) {
          finalBannerUrl = result.url;
          console.log('✅ Banner uploaded:', result.url);
        } else {
          console.error('❌ Banner upload failed:', result.error);
          toast.error('バナーのアップロードに失敗しました', result.error);
        }
      }
      
      if (clipUrl?.startsWith('blob:')) {
        console.log('📸 Uploading clip...');
        const result = await uploadProfileVideo(clipUrl);
        if (result.success && result.url) {
          finalClipUrl = result.url;
          console.log('✅ Clip uploaded:', result.url);
        } else {
          console.error('❌ Clip upload failed:', result.error);
          toast.error('クリップのアップロードに失敗しました', result.error);
        }
      }

      const profileData = {
        name: (name || "").trim(),
        bio: (bio || "").trim() || undefined,
        devices: devices,
        avatarUrl: finalAvatarUrl || undefined,
        bannerUrl: finalBannerUrl || undefined,
        clipUrl: finalClipUrl || undefined,
      };
      
      console.log('📸 Sending profile data:', profileData);
      
      const updateError = await updateProfile(profileData);

      if (updateError) {
        throw new Error(updateError.message);
      }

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
      <div className="p-4 bg-white">
        <p className="text-sm text-gray-600">読み込み中...</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white">
      <div className="fixed top-0 left-0 w-full bg-gray-50 border-b z-10">
        <div className="max-w-2xl mx-auto px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <button onClick={() => router.back()} className="text-gray-600 hover:text-black">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-semibold text-gray-800">プロフィール編集</h2>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              form="profile-form"
              size="sm"
              className="bg-white border text-gray-800 hover:bg-gray-100"
              disabled={saving}
            >
              {saving ? "保存中..." : "保存"}
            </Button>
          </div>
        </div>
      </div>

      <form id="profile-form" onSubmit={handleSubmit} className="space-y-1 pt-16">
        <div className="flex gap-4 mb-4">
          <div className="bg-white border rounded p-4 flex flex-col items-center gap-2 w-[96px]">
            <p className="text-xs font-bold text-gray-600">アイコン</p>
            <div className="flex flex-col items-center">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="px-2 py-[3px] text-xs text-gray-700 border-gray-300 hover:bg-gray-100"
                onClick={() => avatarInputRef.current?.click()}
              >
                変更
              </Button>
              <div className="relative w-16 h-16 mt-2">
                <Avatar className="w-16 h-16 border-2 border-white">
                  <div className="relative w-16 h-16">
                    <Image 
                      src={getImageUrl(avatarUrl, 'AVATAR')} 
                      alt="Avatar" 
                      fill 
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                </Avatar>
                <input
                  type="file"
                  accept="image/*"
                  ref={avatarInputRef}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const url = URL.createObjectURL(file);
                      setAvatarUrl(url);
                    }
                  }}
                />
              </div>
            </div>
          </div>
          <div className="bg-white border rounded p-4 space-y-2 flex-1">
            <div className="flex justify-between items-center">
              <p className="text-xs font-bold text-gray-600">バナー</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="px-2 py-[3px] text-xs text-gray-700 border-gray-300 hover:bg-gray-100"
                onClick={() => bannerInputRef.current?.click()}
              >
                変更
              </Button>
            </div>
            <div className="relative flex-1 h-[100px] rounded overflow-hidden">
              <div className="relative w-full h-full min-h-[100px]">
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
                    const url = URL.createObjectURL(file);
                    setBannerUrl(url);
                  }
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-between items-start bg-white border rounded p-3">
          <label className="text-xs font-medium text-gray-800 w-24 pt-1">使用デバイス</label>
          <div className="flex flex-wrap gap-1 w-full">
            {["PC", "PS", "Switch", "Xbox"].map((d) => (
              <button
                key={d}
                type="button"
                className={`min-w-[48px] h-[32px] px-1 py-[1px] text-[10px] rounded flex items-center justify-center ${
                  devices.includes(d)
                    ? "border border-black text-black bg-white"
                    : "border border-gray-300 bg-gray-200 text-gray-500"
                }`}
                onClick={() => toggleDevice(d)}
              >
                <div className="flex flex-col items-center text-center leading-tight">
                  <span>{d}</span>
                  <Image
                    src={`/assets/icons/devices/${d}.png`}
                    alt={d}
                    width={16}
                    height={16}
                    className={`${devices.includes(d) ? "" : "opacity-40"} mt-0.5`}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-start bg-white border rounded p-3">
          <label className="text-xs font-medium text-gray-800 w-24 pt-1">サービスID</label>
          <input
            type="text"
            value={displayId}
            onChange={(e) => setDisplayId(e.target.value)}
            className="w-full border rounded px-2 py-1 text-black text-sm"
            placeholder="例: tasuku"
          />
        </div>

        <div className="flex justify-between items-start bg-white border rounded p-3">
          <label className="text-xs font-medium text-gray-800 w-24 pt-1">名前</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border rounded px-2 py-1 text-black text-sm"
          />
        </div>

        <div className="flex justify-between items-start bg-white border rounded p-3">
          <label className="text-xs font-medium text-gray-800 w-24 pt-1">自己紹介</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full border rounded px-2 py-1 text-black text-sm"
            rows={3}
          />
        </div>

        <div className="flex flex-col bg-white border rounded p-3">
          <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-medium text-gray-800">マイクリップ</label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="px-2 py-[3px] text-xs text-gray-700 border-gray-300 hover:bg-gray-100"
              onClick={() => clipInputRef.current?.click()}
            >
              変更
            </Button>
          </div>
          <div className="w-full">
            <video controls className="w-full rounded border" src={clipUrl || undefined}>
              お使いのブラウザは動画タグに対応していません。
            </video>
            <input
              type="file"
              accept="video/*"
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
    </div>
  );
}