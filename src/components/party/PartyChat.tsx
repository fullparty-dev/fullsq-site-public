"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { X } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { authFetch } from "@/lib/auth";
import { getImageUrl } from "@/lib/constants/defaultImages";

type PartyChatProps = {
  partyId: string;
  onClose: () => void;
};

type ChatMessageDto = {
  id: string;
  type: "message" | "system";
  senderId?: string;
  senderName?: string;
  senderDisplayID?: string;
  senderAvatarUrl?: string | null;
  content: string;
  sentAt: string;
  isOwn?: boolean;
  systemEventType?: "join" | "leave";
};

export function PartyChat({ partyId, onClose }: PartyChatProps) {
  const { userData } = useAuth();
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const sendingRef = useRef(false);

  const fetchMessages = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const res = await authFetch(`/api/party/${partyId}/chat`, {
        method: "GET",
      });
      const data = (await res.json()) as {
        messages: ChatMessageDto[];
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
  }, [partyId]);

  useEffect(() => {
    void fetchMessages();
  }, [fetchMessages]);

  // リアルタイム更新: SSEを使用
  const handlePartyChat = useCallback(
    (data: unknown) => {
      const eventData = data as {
        partyId: string;
        message: ChatMessageDto;
      };
      // 現在のパーティのメッセージか確認
      if (eventData.partyId === partyId) {
        setMessages((prev) => {
          if (prev.some((msg) => msg.id === eventData.message.id)) {
            return prev;
          }
          return [...prev, eventData.message];
        });
      }
    },
    [partyId]
  );

  useRealtime(
    {
      "party-chat": handlePartyChat,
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
    // 重複実行防止
    if (sendingRef.current) {
      return;
    }

    const trimmedInput = input.trim();
    if (!trimmedInput || isSending) {
      return;
    }

    const contentToSend = input;

    sendingRef.current = true;
    setIsSending(true);
    setError(null);

    const timeoutId = setTimeout(() => {
      sendingRef.current = false;
      setIsSending(false);
    }, 30000);

    try {
      const res = await authFetch(`/api/party/${partyId}/chat/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: contentToSend,
        }),
      });

      const data = (await res.json()) as {
        message: ChatMessageDto;
      };

      if (!data?.message) {
        throw new Error("メッセージの送信に失敗しました: レスポンスが不正です");
      }

      setMessages((prev) => {
        if (prev.some((msg) => msg.id === data.message.id)) {
          return prev;
        }
        return [...prev, data.message];
      });
      setInput("");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "メッセージの送信に失敗しました";
      setError(errorMessage);
    } finally {
      clearTimeout(timeoutId);
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    const scrollHeight = textarea.scrollHeight;
    const maxHeight = 120;
    textarea.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
  }, [input]);

  const myUserId = userData?.id;

  return (
    <div className="flex flex-col h-full w-full bg-background">
      <div className="px-4 py-3 border-b flex items-center gap-3 bg-card/80 backdrop-blur">
        <div className="flex flex-col text-left flex-1">
          <span className="text-sm font-semibold">パーティチャット</span>
          <span className="text-xs text-muted-foreground">
            メンバーと会話できます
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClose}
            aria-label="閉じる"
          >
            <X className="w-4 h-4" />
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
          if (m.type === "system") {
            // システムメッセージ（入退室ログ）
            return (
              <div key={m.id} className="flex justify-center my-2">
                <div className="text-xs text-muted-foreground bg-muted/50 px-3 py-1 rounded-full">
                  {m.content}
                </div>
              </div>
            );
          }

          // 通常のメッセージ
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
          const senderAvatarUrl = m.senderAvatarUrl || null;
          const senderName = m.senderName || "ユーザー";
          const senderDisplayID = m.senderDisplayID || "";

          return (
            <div key={m.id} className="flex justify-start gap-2 items-end">
              <Avatar className="w-7 h-7 shrink-0">
                <Image
                  src={getImageUrl(senderAvatarUrl, "AVATAR")}
                  alt={senderName}
                  width={28}
                  height={28}
                  className="h-full w-full rounded-full object-cover"
                  sizes="28px"
                />
              </Avatar>
              <div className="max-w-[75%]">
                <div className="text-[10px] text-muted-foreground mb-1 px-1">
                  {senderName}
                  {senderDisplayID && ` @${senderDisplayID}`}
                </div>
                <div className="rounded-2xl px-3 py-2 text-xs leading-relaxed bg-muted text-foreground rounded-bl-sm">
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
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="px-3 py-2 border-t bg-card flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          placeholder="メッセージを入力..."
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

