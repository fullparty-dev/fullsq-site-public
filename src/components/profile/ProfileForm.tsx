// プロフィール編集フォーム: ユーザー情報の取得・編集・保存（本番データ）
"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Supabase profiles テーブルの行型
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

// UPDATE用の型（保存に使うプロパティのみ）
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

// displayID バリデーション（小文字化前提でOK）
const DISPLAY_ID_REGEX = /^[a-z0-9._]{3,20}$/;
const RESERVED = new Set(["me", "settings", "admin"]);

export default function ProfileForm() {
  const router = useRouter();

  const [uid, setUid] = useState<string | null>(null);

  const [displayId, setDisplayId] = useState(""); // サービスID（displayID）
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [devices, setDevices] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [clipUrl, setClipUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const clipInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      // 認証状態
      const { data: u } = await supabase.auth.getUser();
      const me = u.user;
      if (!me) {
        router.replace("/auth/login?next=/profile/edit");
        return;
      }
      if (!mounted) return;
      setUid(me.id);

      // プロフィール取得（profiles.id = auth.uid() 前提）
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_id, name, bio, devices, avatar_url, banner_url, clip_url")
        .eq("id", me.id)
        .single<ProfileRow>();

      if (!mounted) return;
      if (error) {
        console.warn("load profile:", error.message);
        setError("プロフィールを取得できませんでした");
        setLoading(false);
        return;
      }

      setDisplayId(data?.display_id ?? "");
      setName(data?.name ?? "");
      setBio(data?.bio ?? "");
      setDevices((data?.devices ?? []) as string[]);
      setAvatarUrl(data?.avatar_url ?? "");
      setBannerUrl(data?.banner_url ?? "");
      setClipUrl(data?.clip_url ?? "");

      setLoading(false);
    };

    run();
    return () => {
      mounted = false;
    };
  }, [router]);

  const toggleDevice = (device: string) => {
    setDevices((prev) =>
      prev.includes(device) ? prev.filter((d) => d !== device) : [...prev, device]
    );
  };

  const normalizeForSave = (url: string) => {
    if (!url) return null;
    if (url.startsWith("blob:")) return null; // その場プレビューは保存しない
    return url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      // displayID を小文字正規化 & バリデーション
      const raw = (displayId || "").trim();
      const lc = raw.toLowerCase();
      if (!DISPLAY_ID_REGEX.test(lc) || RESERVED.has(lc)) {
        throw new Error("サービスIDの形式が正しくありません。");
      }

      // 一意チェック（自分以外に同一display_idが無いこと）
      const { data: conflict } = await supabase
        .from("profiles")
        .select("id")
        .eq("display_id", lc)
        .neq("id", uid)
        .maybeSingle();
      if (conflict) {
        throw new Error("このサービスIDは既に使用されています。");
      }

      const payload: ProfileUpdate = {
        display_id: lc,
        name: (name || "").trim(),
        bio: (bio || "").trim() || null,
        devices: devices,
        avatar_url: normalizeForSave(avatarUrl),
        banner_url: normalizeForSave(bannerUrl),
        clip_url: normalizeForSave(clipUrl),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", uid)
        .select("id")
        .single();

      if (error) throw error;
      setMessage("保存しました。");
      // 必要ならマイページへ戻す: router.push("/profile/me");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "保存に失敗しました";
      setError(msg);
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
            {message && <span className="text-xs text-green-600">{message}</span>}
            {error && <span className="text-xs text-red-600">{error}</span>}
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
                    <Image src={avatarUrl || "/mock/avatar.png"} alt="Avatar" fill className="object-cover" />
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
                  src={bannerUrl || "/mock/banner.png"}
                  alt="Banner"
                  fill
                  className="object-cover object-center rounded-md"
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
            <video controls className="w-full rounded border" src={clipUrl}>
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