"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import { Mail } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { RefreshSpinner } from "@/components/ui/refresh-spinner";
import { useAuth } from "@/hooks/useAuth";
import { authFetch } from "@/lib/auth";
import { getImageUrl } from "@/lib/constants/defaultImages";

type InboxThread = {
  threadKey: string;
  partner: {
    id: string;
    name: string;
    displayID: string;
    avatarUrl: string | null;
  };
  lastSentAt: string;
  lastReadAt: string | null;
  hasUnread: boolean;
  unreadCount: number;
  lastMessagePreview: string;
};

export function DMInbox() {
  const { userData } = useAuth();
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchInbox = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const res = await authFetch("/api/dm/inbox");
      const data = (await res.json()) as {
        success: boolean;
        threads: InboxThread[];
      };

      if (!data.success) {
        setError("DM一覧の取得に失敗しました");
        return;
      }

      setThreads(data.threads);
    } catch (_error) {
      setError("DM一覧の取得に失敗しました");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInbox();
  }, [fetchInbox]);

  if (!userData) {
    return null;
  }

  return (
    <div className="flex flex-col h-full w-full bg-background">
      <div className="px-4 py-3 border-b flex items-center gap-3 bg-card/80 backdrop-blur">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4" />
          <span className="text-sm font-semibold">DM</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">受信トレイ</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => void fetchInbox()}
            disabled={isLoading}
            aria-label="DM一覧を更新"
          >
            <RefreshSpinner size="sm" spinning={false} />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {isLoading && !error && (
          <div className="px-2 py-2">
            <LoadingSpinner text="読み込み中…" size="sm" />
          </div>
        )}

        {error && !isLoading && (
          <div className="text-xs text-destructive text-center mt-4">
            {error}
          </div>
        )}

        {!isLoading && !error && threads.length === 0 && (
          <div className="flex flex-col items-center justify-center mt-10 gap-3 text-center text-xs text-muted-foreground px-4">
            <p>まだDMはありません。</p>
            <p>気になるユーザーのプロフィールからDMを送ってみましょう。</p>
          </div>
        )}

        {!isLoading &&
          !error &&
          threads.map((thread) => (
            <Link
              key={thread.threadKey}
              href={`/dm/${thread.partner.id}`}
              className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-muted/60 transition-colors"
            >
              <Avatar className="w-9 h-9">
                <Image
                  src={getImageUrl(thread.partner.avatarUrl, "AVATAR")}
                  alt={thread.partner.name}
                  width={36}
                  height={36}
                  className="h-full w-full rounded-full object-cover"
                  sizes="36px"
                />
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold truncate">
                    {thread.partner.name}
                  </span>
                  <span className="text-[10px] text-muted-foreground truncate">
                    @{thread.partner.displayID}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                    {new Date(thread.lastSentAt).toLocaleString("ja-JP", {
                      month: "numeric",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {thread.unreadCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="inline-flex items-center justify-center rounded-full text-[10px] min-w-[18px] h-[18px] px-1"
                    >
                      {thread.unreadCount > 99 ? "99+" : thread.unreadCount}
                    </Badge>
                  )}
                </div>
                {thread.lastMessagePreview && (
                  <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                    {thread.lastMessagePreview}
                  </div>
                )}
              </div>
            </Link>
          ))}
      </div>

      <div className="px-3 py-2 border-t bg-card flex items-center justify-end">
        <Button asChild variant="ghost" size="sm" className="text-xs px-2 h-7">
          {/* DM専用のユーザー検索画面へ遷移 */}
          <Link href="/dm/search-users">ユーザーを探す</Link>
        </Button>
      </div>
    </div>
  );
}


