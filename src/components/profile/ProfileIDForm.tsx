"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, X, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMasterData } from "@/hooks/useMasterData";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { getAuthHeaders } from "@/lib/auth";
// isRecordString は不要になったため削除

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
  const { user, userData, fetchUserData } = useAuth();
  const toast = useToast();
  const { data: masterData, loading: masterDataLoading } = useMasterData();

  const [ingameId, setIngameId] = useState<Record<string, string>>({});
  const [vcId, setVcId] = useState<Record<string, string>>({});
  const [isGameModalOpen, setIsGameModalOpen] = useState(false);
  const [isVcModalOpen, setIsVcModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // マスターデータからゲームとVCツールを取得（プロフィール用にフィルター）
  const gameNames = masterData?.games.map((g) => ({ id: g.id, name: g.name })) || [];
  const vcToolNames = masterData?.vcTools.filter(v => !['in_game', 'none'].includes(v.id)).map((v) => ({ id: v.id, name: v.name })) || [];

  // IDから名前へのマッピング
  const gameIdToName = Object.fromEntries(gameNames.map(g => [g.id, g.name]));
  const vcIdToName = Object.fromEntries(vcToolNames.map(v => [v.id, v.name]));

  useEffect(() => {
    // ユーザーデータが読み込まれたら初期化
    if (userData?.gameProfile) {
      const gameProfile = userData.gameProfile;
      
      // 構造化データから初期化
      const ingameIdData: Record<string, string> = {};
      const vcIdData: Record<string, string> = {};
      
      // gameIdsからingameIdを構築
      if (gameProfile.gameIds) {
        gameProfile.gameIds.forEach(item => {
          ingameIdData[item.gameId] = item.value;
        });
      }
      
      // vcIdsからvcIdを構築
      if (gameProfile.vcIds) {
        gameProfile.vcIds.forEach(item => {
          vcIdData[item.vcToolId] = item.value;
        });
      }
      
      setIngameId(ingameIdData);
      setVcId(vcIdData);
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

  const handleSelectIngameId = (gameId: string) => {
    setIngameId((prev) => ({ ...prev, [gameId]: "" }));
    setIsGameModalOpen(false);
  };

  const handleSelectVcId = (toolId: string) => {
    setVcId((prev) => ({ ...prev, [toolId]: "" }));
    setIsVcModalOpen(false);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (!user) {
        toast.error("未ログインです", "ログイン後に保存してください。");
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
      const requestBody = {
        ingameId: cleanIngame,
        vcId: cleanVc,
      };
      

      
      const response = await fetch('/api/user/game-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(requestBody),
      });


      
      if (response.ok) {
        await response.json();
  
        toast.success("保存しました");
        
        // 保存後にユーザーデータを再取得して状態を更新
        // 少し遅延を入れてからデータを再取得（APIの反映を待つ）
        setTimeout(async () => {
          await fetchUserData();
        }, 500);
  
      } else {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { error: `Server error (${response.status})` };
        }
        console.error('🎮 Error response:', errorData);
        
        // エラーメッセージの詳細化
        if (response.status === 500) {
          throw new Error(errorData.details || errorData.error || "サーバーエラーが発生しました");
        } else if (response.status === 401) {
          throw new Error("認証が無効です。再ログインしてください");
        } else if (response.status === 400) {
          throw new Error(errorData.details?.join(', ') || errorData.error || "入力データが無効です");
        } else {
          throw new Error(errorData.error || "保存に失敗しました");
        }
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "保存に失敗しました";
      console.error('🎮 Save error:', e);
      toast.error("保存に失敗しました", msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading || masterDataLoading) {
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



  return (
    <div className="p-4">
      <div className="fixed top-0 left-0 w-full bg-card border-b border-border z-10">
        <div className="px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <button onClick={() => router.back()} className="text-muted-foreground hover:text-foreground">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-semibold text-foreground">ゲームID・VCツールID</h2>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              form="id-form"
              size="sm"
              variant="default"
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
        onSubmit={async (e) => {
          e.preventDefault();
          await handleSubmit();
        }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm text-foreground">ゲームID</h3>
            <Button
              type="button"
              size="sm"
              variant="default"
              className="px-2 py-1"
              onClick={() => setIsGameModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {Object.entries(ingameId).map(([gameId, id]) => (
            <div key={gameId} className="mb-2 border border-border rounded p-3 bg-card shadow-sm">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-foreground w-24">{gameIdToName[gameId] || gameId}</label>
                <Input
                  value={id}
                  onChange={(e) => handleChange("ingameId", gameId, e.target.value)}
                  className="text-foreground text-sm h-8 px-2 py-1 flex-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-transparent p-1"
                  onClick={() => handleDeleteIngameId(gameId)}
                  type="button"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <hr className="my-6 border-t border-border" />
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm text-foreground">VCツールID</h3>
            <Button
              type="button"
              size="sm"
              variant="default"
              className="px-2 py-1"
              onClick={() => setIsVcModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {Object.entries(vcId).map(([toolId, id]) => (
            <div key={toolId} className="mb-2 border border-border rounded p-3 bg-card shadow-sm">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-foreground w-24">{vcIdToName[toolId] || toolId}</label>
                <Input
                  value={id}
                  onChange={(e) => handleChange("vcId", toolId, e.target.value)}
                  className="text-foreground text-sm h-8 px-2 py-1 flex-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-transparent p-1"
                  onClick={() => handleDeleteVcId(toolId)}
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
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-card rounded shadow p-4 max-w-xs w-full">
            <h4 className="text-sm font-semibold mb-2 text-foreground">ゲームを選択</h4>
            <ul className="space-y-1">
              {gameNames
                .filter((g) => !(g.id in ingameId))
                .map((g) => (
                  <li key={g.id}>
                    <button
                      onClick={() => handleSelectIngameId(g.id)}
                      className="w-full text-left px-2 py-1 rounded hover:bg-accent text-sm text-foreground"
                    >
                      {g.name}
                    </button>
                  </li>
                ))}
            </ul>
            <Button
              size="sm"
              variant="default"
              className="mt-4 text-xs"
              onClick={() => setIsGameModalOpen(false)}
            >
              閉じる
            </Button>
          </div>
        </div>
      )}

      {/* VC tool selection modal */}
      {isVcModalOpen && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-card rounded shadow p-4 max-w-xs w-full">
            <h4 className="text-sm font-semibold mb-2 text-foreground">VCツールを選択</h4>
            <ul className="space-y-1">
              {vcToolNames
                .filter((v) => !(v.id in vcId))
                .map((v) => (
                  <li key={v.id}>
                    <button
                      onClick={() => handleSelectVcId(v.id)}
                      className="w-full text-left px-2 py-1 rounded hover:bg-accent text-sm text-foreground"
                    >
                      {v.name}
                    </button>
                  </li>
                ))}
            </ul>
            <Button
              size="sm"
              variant="default"
              className="mt-4 text-xs"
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