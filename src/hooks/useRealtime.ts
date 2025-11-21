"use client";

import { useEffect, useRef } from "react";

import { registerHandler } from "@/lib/realtime-client";

type RealtimeEventType = "notification" | "party-update" | "dm" | "match" | "connected";

type EventHandler = (data: unknown) => void;

/**
 * SSE（Server-Sent Events）を使用したリアルタイム通信フック
 * 
 * グローバルな接続管理を使用して、複数のコンポーネントで1つの接続を共有します
 * 
 * @param handlers イベントタイプごとのハンドラー
 * @param enabled 接続を有効にするかどうか
 */
export function useRealtime(
  handlers: Partial<Record<RealtimeEventType, EventHandler>>,
  enabled = true
) {
  const handlersRef = useRef(handlers);
  const unregisterRefs = useRef<Array<() => void>>([]);

  // ハンドラーを最新の状態に保つ
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!enabled) {
      // すべてのハンドラーを登録解除
      unregisterRefs.current.forEach((unregister) => unregister());
      unregisterRefs.current = [];
      return;
    }

    // ハンドラーを登録
    const unregisters: Array<() => void> = [];
    Object.entries(handlersRef.current).forEach(([eventType, handler]) => {
      if (handler !== undefined && handler !== null) {
        // eslint-disable-next-line no-console
        console.log(`[useRealtime] Registering handler for ${eventType}`);
        const unregister = registerHandler(
          eventType as RealtimeEventType,
          (data) => {
            // 最新のハンドラーを呼び出す
            const currentHandler = handlersRef.current[eventType as RealtimeEventType];
            if (currentHandler !== undefined && currentHandler !== null) {
              currentHandler(data);
            }
          }
        );
        unregisters.push(unregister);
      }
    });

    unregisterRefs.current = unregisters;

    return () => {
      // クリーンアップ: すべてのハンドラーを登録解除
      // eslint-disable-next-line no-console
      console.log(`[useRealtime] Unregistering ${unregisters.length} handlers`);
      unregisters.forEach((unregister) => unregister());
    };
  }, [enabled]);
}

