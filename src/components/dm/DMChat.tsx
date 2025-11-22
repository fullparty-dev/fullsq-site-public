"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ArrowLeft } from "lucide-react";

import type { User } from "@prisma/client";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { RefreshSpinner } from "@/components/ui/refresh-spinner";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { authFetch } from "@/lib/auth";
import { getImageUrl } from "@/lib/constants/defaultImages";

type DMChatProps = {
  targetUser: Pick<User, "id" | "name" | "displayID" | "avatarUrl">;
};

type DirectMessageDto = {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  sentAt: string;
  isOwn: boolean;
};

export function DMChat({ targetUser }: DMChatProps) {
  const router = useRouter();
  const { userData } = useAuth();
  const [messages, setMessages] = useState<DirectMessageDto[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const sendingRef = useRef(false); // 送信処理の進行中フラグ（重複実行防止）
  const fetchMessages = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const res = await authFetch(`/api/dm/conversation/${targetUser.id}`, {
        method: "GET",
      });
      const data = (await res.json()) as {
        messages: DirectMessageDto[];
      };
      setMessages(data.messages);
    } catch (_error) {
      setError("メッセージの取得に失敗しました");
    } finally {
      setIsLoading(false);
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: "auto" });
      });
    }
  }, [targetUser.id]);

  useEffect(() => {
    void fetchMessages();
  }, [fetchMessages]);

  // DMを開いた時に、その送信者からの未読通知を既読にする
  useEffect(() => {
    const markNotificationsAsRead = async () => {
      if (!userData?.id || !targetUser.id) return;
      
      try {
        await authFetch('/api/notifications/mark-dm-read-by-sender', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            senderId: targetUser.id,
          }),
        });
      } catch {
        // エラーは無視（通知の既読化は重要ではない）
      }
    };

    void markNotificationsAsRead();
  }, [targetUser.id, userData?.id]);

  // 🚀 リアルタイム更新: SSEを使用
  // useCallbackでハンドラーをメモ化して再レンダリングを防ぐ
  const handleDM = useCallback((data: unknown) => {
    // DMが来たらメッセージを追加
    const dmData = data as DirectMessageDto;
    // 現在のチャット相手とのメッセージか確認
    if (
      (dmData.senderId === targetUser.id && dmData.receiverId === userData?.id) ||
      (dmData.receiverId === targetUser.id && dmData.senderId === userData?.id)
    ) {
      setMessages((prev) => {
        if (prev.some((msg) => msg.id === dmData.id)) {
          return prev;
        }
        return [...prev, { ...dmData, isOwn: dmData.senderId === userData?.id }];
      });
    }
  }, [targetUser.id, userData?.id]);

  useRealtime(
    {
      dm: handleDM,
    },
    !!userData?.id
  );

  useEffect(() => {
    // 新しいメッセージ追加時にスクロール
    if (messages.length > 0) {
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, [messages]);

  const handleSend = async () => {
    // 重複実行防止: useRefでチェック
    if (sendingRef.current) {
      return;
    }

    // 改行を許可するため、先頭・末尾の空白のみ削除（改行は保持）
    const trimmedInput = input.trim();
    if (!trimmedInput || isSending) {
      return;
    }

    const contentToSend = input; // 改行を含む内容をそのまま送信

    // 送信開始フラグを設定
    sendingRef.current = true;
    setIsSending(true);
    setError(null);

    // 安全策: タイムアウトで強制的にリセット（30秒後）
    const timeoutId = setTimeout(() => {
      sendingRef.current = false;
      setIsSending(false);
    }, 30000);

    try {
      const res = await authFetch("/api/dm/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receiverId: targetUser.id,
          content: contentToSend,
        }),
      });

      // authFetchはエラー時にthrowするので、ここに到達した場合は成功
      const data = (await res.json()) as {
        message: DirectMessageDto;
      };

      if (!data?.message) {
        throw new Error("メッセージの送信に失敗しました: レスポンスが不正です");
      }

      // メッセージを追加（重複チェック）
      setMessages((prev) => {
        if (prev.some((msg) => msg.id === data.message.id)) {
          return prev;
        }
        return [...prev, { ...data.message, isOwn: true }];
      });
      setInput("");
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : "メッセージの送信に失敗しました";
      setError(errorMessage);
    } finally {
      // タイムアウトをクリア
      clearTimeout(timeoutId);
      // 送信完了フラグをリセット
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
    // Shift+Enter は改行として動作（デフォルト動作のまま）
  };

  // Textareaの高さを自動調整
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // 高さをリセットしてからスクロール高さを取得
    textarea.style.height = 'auto';
    const scrollHeight = textarea.scrollHeight;
    const maxHeight = 120; // max-h-[120px]に対応
    textarea.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
  }, [input]);

  const myUserId = userData?.id;
  const goToProfile = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    router.push(`/profile/${targetUser.displayID}`);
  };

  return (
    <div className="flex flex-col h-full w-full bg-background">
      <div className="px-4 py-3 border-b flex items-center gap-3 bg-card/80 backdrop-blur">
        <button
          type="button"
          onClick={() => router.push("/dm")}
          className="p-1 -ml-1 rounded-full hover:bg-muted/60 transition-colors"
          aria-label="DM一覧に戻る"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => goToProfile(e)}
          className="flex flex-col text-left"
        >
          <span className="text-sm font-semibold">
            {targetUser.name}
          </span>
          <span className="text-xs text-muted-foreground">
            @{targetUser.displayID}
          </span>
        </button>
        <div className="ml-auto">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => void fetchMessages()}
            disabled={isLoading}
            aria-label="メッセージを更新"
          >
            <RefreshSpinner size="sm" spinning={false} />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {isLoading && (
          <div className="text-center mt-4">
            <LoadingSpinner text="メッセージを読み込み中です…" size="sm" />
          </div>
        )}
        {error && (
          <div className="text-xs text-destructive text-center mt-2">
            {error}
          </div>
        )}
        {!isLoading && messages.length === 0 && !error && (
          <div className="text-xs text-muted-foreground text-center mt-4">
            まだメッセージはありません。最初のメッセージを送ってみましょう。
          </div>
        )}

        {messages.map((m) => {
          const isOwn = myUserId === m.senderId;

          if (isOwn) {
            // 自分のメッセージ（右側・アイコンなし）
            return (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed bg-primary text-primary-foreground rounded-br-sm">
                  <div className="whitespace-pre-wrap break-words">
                    {m.content}
                  </div>
                  <div className="mt-1 text-[10px] opacity-70 text-right">
                    {new Date(m.sentAt).toLocaleTimeString("ja-JP", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            );
          }

          // 相手のメッセージ（左側・アイコン付き）
          return (
            <div key={m.id} className="flex justify-start gap-2 items-end">
              <button
                type="button"
                onClick={goToProfile}
                className="shrink-0"
                aria-label={`${targetUser.name}のプロフィールを開く`}
              >
                <Avatar className="w-7 h-7">
                  <Image
                    src={getImageUrl(targetUser.avatarUrl, "AVATAR")}
                    alt={targetUser.name}
                    width={28}
                    height={28}
                    className="h-full w-full rounded-full object-cover"
                    sizes="28px"
                  />
                </Avatar>
              </button>
              <div className="max-w-[75%] rounded-2xl px-3 py-2 text-xs leading-relaxed bg-muted text-foreground rounded-bl-sm">
                <div className="whitespace-pre-wrap break-words">
                  {m.content}
                </div>
                <div className="mt-1 text-[10px] opacity-70 text-right">
                  {new Date(m.sentAt).toLocaleTimeString("ja-JP", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="px-3 py-2 border-t bg-card flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          placeholder={`${targetUser.name}さんにメッセージを送る`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          className="min-h-[40px] max-h-[120px] resize-none text-xs overflow-y-auto"
        />
        <Button
          size="sm"
          disabled={isSending || !input.trim()}
          onClick={() => void handleSend()}
          className="shrink-0"
        >
          送信
        </Button>
      </div>
    </div>
  );
}


