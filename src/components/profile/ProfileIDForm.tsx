"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, X, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { ALL_GAMES, ALL_VC_TOOLS } from "@/lib/constants/masterData";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Supabase: user_game_profiles の行型とアップサート用型
type UserGameProfilesRow = {
  user_id?: string;
  userId?: string;
  ingame_id?: Record<string, string> | null;
  ingameId?: Record<string, string> | null;
  vc_id?: Record<string, string> | null;
  vcId?: Record<string, string> | null;
  updated_at?: string | null;
  updatedAt?: string | null;
};

type UserGameProfilesUpsert = {
  user_id: string;
  ingame_id: Record<string, string>;
  vc_id: Record<string, string>;
  updated_at: string;
};

export function ProfileIDForm() {
  const router = useRouter();

  const [authUid, setAuthUid] = useState<string | null>(null);
  const [ingameId, setIngameId] = useState<Record<string, string>>({});
  const [vcId, setVcId] = useState<Record<string, string>>({});
  const [isGameModalOpen, setIsGameModalOpen] = useState(false);
  const [isVcModalOpen, setIsVcModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const gameNames = ALL_GAMES.map((g) => g.name);
  const vcToolNames = ALL_VC_TOOLS.map((v) => v.name);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? null;
      if (!mounted) return;
      setAuthUid(uid);

      if (!uid) {
        setLoading(false);
        return;
      }

      // 既存のID群を取得（なければ空のまま）
      const { data, error } = await supabase
        .from("user_game_profiles")
        .select("*")
        .or(`user_id.eq.${uid},userId.eq.${uid}`)
        .maybeSingle<UserGameProfilesRow>();

      if (error) {
        // 行が無いだけなら無視（PostgRESTのエラーコードを気にせずスルー）
        console.warn("load game profiles:", error.message);
      }
      if (data) {
        const gi = data.ingame_id ?? data.ingameId ?? {};
        const vi = data.vc_id ?? data.vcId ?? {};
        setIngameId((gi ?? {}) as Record<string, string>);
        setVcId((vi ?? {}) as Record<string, string>);
      }

      setLoading(false);
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthUid(session?.user?.id ?? null);
    });

    run();

    return () => {
      mounted = false;
      sub.subscription?.unsubscribe?.();
    };
  }, []);

  const handleChange = (
    type: "ingameId" | "vcId",
    key: string,
    value: string
  ) => {
    if (type === "ingameId") {
      setIngameId((prev) => ({ ...prev, [key]: value }));
    } else {
      setVcId((prev) => ({ ...prev, [key]: value }));
    }
  };

  // 削除ハンドラ
  const handleDeleteIngameId = (game: string) => {
    setIngameId((prev) => {
      const copy = { ...prev } as Record<string, string>;
      delete copy[game];
      return copy;
    });
  };

  const handleDeleteVcId = (tool: string) => {
    setVcId((prev) => {
      const copy = { ...prev } as Record<string, string>;
      delete copy[tool];
      return copy;
    });
  };

  const handleSelectIngameId = (game: string) => {
    setIngameId((prev) => ({ ...prev, [game]: "" }));
    setIsGameModalOpen(false);
  };

  const handleSelectVcId = (tool: string) => {
    setVcId((prev) => ({ ...prev, [tool]: "" }));
    setIsVcModalOpen(false);
  };

  const handleSubmit = async () => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
       const { data: u } = await supabase.auth.getUser();
       const uid = u.user?.id;
      if (!uid) {
        setError("未ログインです。ログイン後に保存してください。");
        return;
      }

      // 空文字は保存しない（前後空白はtrim）
      const cleanIngame = Object.fromEntries(
        Object.entries(ingameId)
          .map(([k, v]) => [k, (v ?? "").trim()])
          .filter(([_, v]) => (v as string).length > 0)
      );
      const cleanVc = Object.fromEntries(
        Object.entries(vcId)
          .map(([k, v]) => [k, (v ?? "").trim()])
          .filter(([_, v]) => (v as string).length > 0)
      );

      const payload: UserGameProfilesUpsert = {
        user_id: uid,
        ingame_id: cleanIngame,
        vc_id: cleanVc,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("user_game_profiles")
        .upsert(payload, { onConflict: "user_id" });

      if (error) throw error;
      setMessage("保存しました。");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "保存に失敗しました";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4">
        <p className="text-sm text-gray-600">読み込み中...</p>
      </div>
    );
  }

  if (!authUid) {
    return (
      <div className="p-4">
        <p className="text-red-500 text-sm">ログイン情報が見つかりません。</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="fixed top-0 left-0 w-full bg-gray-50 border-b z-10">
        <div className="px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <button onClick={() => router.back()} className="text-gray-600 hover:text-black">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-semibold text-gray-800">ゲームID・VCツールID</h2>
          </div>
          <div className="flex items-center gap-3">
            {message && <span className="text-xs text-green-600">{message}</span>}
            {error && <span className="text-xs text-red-600">{error}</span>}
            <Button
              type="submit"
              form="id-form"
              size="sm"
              className="bg-white border text-black hover:bg-gray-100"
              disabled={saving}
            >
              {saving ? "保存中..." : "保存"}
            </Button>
          </div>
        </div>
      </div>

      <form
        id="id-form"
        className="space-y-6 pt-16"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm text-gray-800">ゲームID</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-gray-700 px-2 py-1 border border-gray-300 hover:bg-gray-100"
              onClick={() => setIsGameModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {Object.entries(ingameId).map(([game, id]) => (
            <div key={game} className="mb-2 border rounded p-3 bg-white shadow-sm">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-gray-700 w-24">{game}</label>
                <Input
                  value={id}
                  onChange={(e) => handleChange("ingameId", game, e.target.value)}
                  className="text-black text-sm h-8 px-2 py-1 flex-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:bg-transparent p-1"
                  onClick={() => handleDeleteIngameId(game)}
                  type="button"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <hr className="my-6 border-t border-gray-200" />
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm text-gray-800">VCツールID</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-gray-700 px-2 py-1 border border-gray-300 hover:bg-gray-100"
              onClick={() => setIsVcModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {Object.entries(vcId).map(([tool, id]) => (
            <div key={tool} className="mb-2 border rounded p-3 bg-white shadow-sm">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-gray-700 w-24">{tool}</label>
                <Input
                  value={id}
                  onChange={(e) => handleChange("vcId", tool, e.target.value)}
                  className="text-black text-sm h-8 px-2 py-1 flex-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:bg-transparent p-1"
                  onClick={() => handleDeleteVcId(tool)}
                  type="button"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </form>

      {/* Game selection modal */}
      {isGameModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow p-4 max-w-xs w-full">
            <h4 className="text-sm font-semibold mb-2">ゲームを選択</h4>
            <ul className="space-y-1">
              {gameNames
                .filter((g) => !(g in ingameId))
                .map((g) => (
                  <li key={g}>
                    <button
                      onClick={() => handleSelectIngameId(g)}
                      className="w-full text-left px-2 py-1 rounded hover:bg-gray-100 text-sm text-black"
                    >
                      {g}
                    </button>
                  </li>
                ))}
            </ul>
            <Button
              size="sm"
              variant="outline"
              className="mt-4 text-xs text-black"
              onClick={() => setIsGameModalOpen(false)}
            >
              閉じる
            </Button>
          </div>
        </div>
      )}

      {/* VC tool selection modal */}
      {isVcModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow p-4 max-w-xs w-full">
            <h4 className="text-sm font-semibold mb-2">VCツールを選択</h4>
            <ul className="space-y-1">
              {vcToolNames
                .filter((v) => !(v in vcId))
                .map((v) => (
                  <li key={v}>
                    <button
                      onClick={() => handleSelectVcId(v)}
                      className="w-full text-left px-2 py-1 rounded hover:bg-gray-100 text-sm text-black"
                    >
                      {v}
                    </button>
                  </li>
                ))}
            </ul>
            <Button
              size="sm"
              variant="outline"
              className="mt-4 text-xs text-black"
              onClick={() => setIsVcModalOpen(false)}
            >
              閉じる
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}