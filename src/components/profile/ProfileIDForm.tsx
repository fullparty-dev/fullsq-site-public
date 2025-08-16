"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, X, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { ALL_GAMES, ALL_VC_TOOLS } from "@/lib/constants/masterData";
import { ErrorMessage } from "@/components/ui/error-message";
import { SuccessMessage } from "@/components/ui/success-message";
import { useAuth } from "@/hooks/useAuth";
import { getAuthHeaders } from "@/lib/auth";
import { isRecordString } from "@/types/schema";

// 未使用の型定義をコメントアウト
/*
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
*/

export function ProfileIDForm() {
  const router = useRouter();
  const { user, userData } = useAuth();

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
    // ユーザーデータが読み込まれたら初期化
    if (userData?.gameProfile) {
      const gameProfile = userData.gameProfile;
      
      // 型安全な初期化
      const ingameIdData = gameProfile.ingameId ?? {};
      const vcIdData = gameProfile.vcId ?? {};
      
      if (isRecordString(ingameIdData)) {
        setIngameId(ingameIdData);
      } else {
        setIngameId({});
      }
      
      if (isRecordString(vcIdData)) {
        setVcId(vcIdData);
      } else {
        setVcId({});
      }
    }
    setLoading(false);
  }, [userData]);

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
      if (!user) {
        setError("未ログインです。ログイン後に保存してください。");
        return;
      }

      // 空文字は保存しない（前後空白はtrim）
      const cleanIngame = Object.fromEntries(
        Object.entries(ingameId)
          .map(([k, v]) => [k, (v ?? "").trim()])
          .filter(([, v]) => typeof v === 'string' && v.length > 0)
      );
      const cleanVc = Object.fromEntries(
        Object.entries(vcId)
          .map(([k, v]) => [k, (v ?? "").trim()])
          .filter(([, v]) => typeof v === 'string' && v.length > 0)
      );

      // APIルート経由で保存
      const headers = await getAuthHeaders();
      const response = await fetch('/api/user/game-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          ingameId: cleanIngame,
          vcId: cleanVc,
        }),
      });

      if (response.ok) {
        setMessage("保存しました。");
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "保存に失敗しました");
      }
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
            <SuccessMessage 
              message={message} 
              onDismiss={() => setMessage(null)}
              className="text-xs"
            />
            <ErrorMessage 
              error={error} 
              onDismiss={() => setError(null)}
              className="text-xs"
            />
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