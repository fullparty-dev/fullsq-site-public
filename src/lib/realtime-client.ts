/**
 * グローバルなSSE接続管理
 * 複数のコンポーネントで1つの接続を共有
 */

import { getAuthToken } from "@/lib/auth";
import { logger } from "@/lib/logger";

type RealtimeEventType = "notification" | "party-update" | "dm" | "match" | "connected" | "maintenance" | "ban" | "party-chat";
type EventHandler = (data: unknown) => void;

// 定数定義
const INITIAL_RECONNECT_DELAY = 3000; // 初期再接続待機時間（3秒）
const MAX_RECONNECT_DELAY = 30000; // 最大再接続待機時間（30秒）
const MAX_RECONNECT_ATTEMPTS = 10; // 最大再接続試行回数
const MAX_BUFFER_SIZE = 10 * 1024; // 最大バッファサイズ（10KB）

interface ConnectionState {
  reader: ReadableStreamDefaultReader<Uint8Array> | null;
  abortController: AbortController | null;
  isConnecting: boolean;
  reconnectTimeout: NodeJS.Timeout | null;
  handlers: Map<RealtimeEventType, Set<EventHandler>>;
  isExplicitlyConnected: boolean; // AuthProviderで明示的に確立された接続かどうか
  reconnectAttempts: number; // 再接続試行回数
}

// グローバルな接続状態
let connectionState: ConnectionState | null = null;

/**
 * イベントハンドラーを登録
 */
export function registerHandler(
  eventType: RealtimeEventType,
  handler: EventHandler
): () => void {
  if (!connectionState) {
    connectionState = {
      reader: null,
      abortController: null,
      isConnecting: false,
      reconnectTimeout: null,
      handlers: new Map(),
      isExplicitlyConnected: false,
      reconnectAttempts: 0,
    };
  }

  if (!connectionState.handlers.has(eventType)) {
    connectionState.handlers.set(eventType, new Set());
  }

  connectionState.handlers.get(eventType)!.add(handler);

  // 接続が存在しない、または接続が閉じられている場合は接続を開始
  // ただし、既に接続中または接続が存在する場合は何もしない
  if (!connectionState.reader && !connectionState.isConnecting) {
    void connect();
  }

  // 登録解除関数を返す
  return () => {
    if (connectionState) {
      const handlers = connectionState.handlers.get(eventType);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          connectionState.handlers.delete(eventType);
        }
      }

      // すべてのハンドラーが登録解除されたら接続を閉じる
      // ただし、AuthProviderで明示的に確立された接続の場合は閉じない
      if (connectionState.handlers.size === 0 && !connectionState.isExplicitlyConnected) {
        disconnect();
      }
    }
  };
}

/**
 * 再接続待機時間を計算（指数バックオフ）
 */
function getReconnectDelay(attempts: number): number {
  const delay = INITIAL_RECONNECT_DELAY * Math.pow(2, attempts);
  return Math.min(delay, MAX_RECONNECT_DELAY);
}

/**
 * SSE接続を確立
 */
async function connect(): Promise<void> {
  if (!connectionState) {
    connectionState = {
      reader: null,
      abortController: null,
      isConnecting: false,
      reconnectTimeout: null,
      handlers: new Map(),
      isExplicitlyConnected: false,
      reconnectAttempts: 0,
    };
  }

  // 既に接続中、または接続が存在する場合は何もしない
  if (connectionState.isConnecting) {
    return;
  }

  if (connectionState.reader) {
    return;
  }

  connectionState.isConnecting = true;

  try {
    const token = await getAuthToken();
    if (!token) {
      connectionState.isConnecting = false;
      return;
    }

    // 既存の接続を閉じる
    if (connectionState.abortController) {
      connectionState.abortController.abort();
    }

    const abortController = new AbortController();
    connectionState.abortController = abortController;

    const url = `/api/realtime`;
    
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: abortController.signal,
      });
    } catch (fetchError) {
      // fetch自体が失敗した場合（ネットワークエラーなど）
      if (fetchError instanceof Error) {
        if (fetchError.name === "AbortError") {
          // 意図的な中断（Fast Refreshなど）は正常な動作
          return; // エラーを再スローせずに終了
        }
        
        // ネットワークエラー（Load failed、NetworkErrorなど）は警告レベルでログに記録
        // Sentryには送信しない（一時的なネットワーク問題のため）
        // SafariのLoad failedエラーは、messageが空の場合があるため、toString()も確認
        const errorString = fetchError.toString();
        const errorMessage = fetchError.message || "";
        const isNetworkError = 
          errorMessage.includes("Load failed") ||
          errorString.includes("Load failed") ||
          errorMessage.includes("NetworkError") ||
          errorString.includes("NetworkError") ||
          errorMessage.includes("Failed to fetch") ||
          errorString.includes("Failed to fetch") ||
          (fetchError.name === "TypeError" && (errorMessage.includes("Load failed") || errorString.includes("Load failed")));
        
        if (isNetworkError) {
          // ネットワークエラーは警告として記録（Sentryには送信しない）
          logger.warn("[RealtimeClient] Network error during connection", {
            action: "realtime_connect",
            errorName: fetchError.name,
            errorMessage: errorMessage || errorString,
          });
        } else {
          // その他のエラー（サーバーエラーなど）はエラーログに出力（Sentryに送信）
          logger.error("[RealtimeClient] Fetch failed", fetchError, {
            action: "realtime_connect",
            errorName: fetchError.name,
          });
        }
      }
      
      // ネットワークエラーの場合は再接続を試みる（エラーを再スローしない）
      if (fetchError instanceof Error) {
        const errorString = fetchError.toString();
        const errorMessage = fetchError.message || "";
        const isNetworkErrorForReconnect = 
          errorMessage.includes("Load failed") ||
          errorString.includes("Load failed") ||
          errorMessage.includes("NetworkError") ||
          errorString.includes("NetworkError") ||
          errorMessage.includes("Failed to fetch") ||
          errorString.includes("Failed to fetch");
        
        if (isNetworkErrorForReconnect) {
          connectionState.isConnecting = false;
          scheduleReconnect();
          return;
        }
      }
      
      throw fetchError; // その他のエラーは上位のcatchブロックで処理
    }

    if (!response.ok) {
      logger.error("[RealtimeClient] Failed to connect", undefined, {
        action: "realtime_connect",
        statusCode: response.status,
      });
      connectionState.isConnecting = false;
      // 再接続を試みる（最大試行回数をチェック）
      scheduleReconnect();
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      logger.error("[RealtimeClient] No reader available", undefined, {
        action: "realtime_connect",
      });
      connectionState.isConnecting = false;
      scheduleReconnect();
      return;
    }

    connectionState.reader = reader;
    connectionState.isConnecting = false;
    // 接続成功時に再接続試行回数をリセット
    connectionState.reconnectAttempts = 0;
    const decoder = new TextDecoder();

    let buffer = "";

    // ストリームを読み取り
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        connectionState.reader = null;
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      // バッファサイズの制限（メモリリーク防止）
      if (buffer.length > MAX_BUFFER_SIZE) {
        // 最新のMAX_BUFFER_SIZE分だけを保持
        buffer = buffer.slice(-MAX_BUFFER_SIZE);
      }

      // SSEイベントをパース（空行で区切られたイベント）
      const events = buffer.split("\n\n");
      buffer = events.pop() || ""; // 最後の不完全なイベントを保持

      for (const eventText of events) {
        if (!eventText.trim()) continue;

        let eventType: string | null = null;
        let eventData: string | null = null;

        const lines = eventText.split("\n");
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.substring(7).trim();
          } else if (line.startsWith("data: ")) {
            // 複数行のdataに対応
            const dataLine = line.substring(6);
            if (eventData === null) {
              eventData = dataLine;
            } else {
              eventData += "\n" + dataLine;
            }
          }
        }

        if (eventType && eventData) {
          try {
            const data = JSON.parse(eventData);

            // すべてのハンドラーにイベントを配信
            const handlers = connectionState.handlers.get(
              eventType as RealtimeEventType
            );
            if (handlers) {
              handlers.forEach((handler) => {
                try {
                  handler(data);
                } catch (error) {
                  logger.error(
                    "[RealtimeClient] Handler error",
                    error instanceof Error ? error : new Error(String(error)),
                    {
                      action: "realtime_handler",
                      eventType,
                    }
                  );
                }
              });
            }
          } catch (error) {
            logger.error(
              "[RealtimeClient] Failed to parse event data",
              error instanceof Error ? error : new Error(String(error)),
              {
                action: "realtime_parse",
                eventType,
                eventDataLength: eventData?.length,
              }
            );
          }
        }
      }
    }

    // ストリームが閉じられたら再接続を試みる
    scheduleReconnect();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      // 意図的な中断
      if (connectionState) {
        connectionState.isConnecting = false;
        connectionState.reader = null;
      }
      return;
    }
    
    const errorObj = error instanceof Error ? error : new Error(String(error));
    
    // ネットワークエラーは警告レベルでログに記録（Sentryには送信しない）
    // SafariのLoad failedエラーは、messageが空の場合があるため、toString()も確認
    const errorString = errorObj.toString();
    const errorMessage = errorObj.message || "";
    const isNetworkError = 
      errorMessage.includes("Load failed") ||
      errorString.includes("Load failed") ||
      errorMessage.includes("NetworkError") ||
      errorString.includes("NetworkError") ||
      errorMessage.includes("Failed to fetch") ||
      errorString.includes("Failed to fetch") ||
      (errorObj.name === "TypeError" && (errorMessage.includes("Load failed") || errorString.includes("Load failed")));
    
    if (isNetworkError) {
      logger.warn(
        "[RealtimeClient] Network error during connection",
        {
          action: "realtime_connect",
          errorName: errorObj.name,
          errorMessage: errorMessage || errorString,
        }
      );
    } else {
      // その他のエラーはエラーログに出力（Sentryに送信）
      logger.error(
        "[RealtimeClient] Connection error",
        errorObj,
        {
          action: "realtime_connect",
        }
      );
    }
    
    if (connectionState) {
      connectionState.isConnecting = false;
      connectionState.reader = null;
      // 再接続を試みる
      scheduleReconnect();
    }
  }
}

/**
 * 再接続をスケジュール（指数バックオフと最大試行回数を考慮）
 */
function scheduleReconnect(): void {
  if (!connectionState) return;

  // ハンドラーが存在しない場合は再接続しない
  if (connectionState.handlers.size === 0) {
    return;
  }

  // 最大試行回数を超えた場合は再接続を停止
  if (connectionState.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    logger.error(
      `[RealtimeClient] Maximum reconnect attempts (${MAX_RECONNECT_ATTEMPTS}) reached. Please refresh the page.`,
      undefined,
      {
        action: "realtime_reconnect",
        maxAttempts: MAX_RECONNECT_ATTEMPTS,
      }
    );
    return;
  }

  // 再接続試行回数をインクリメント
  connectionState.reconnectAttempts++;
  const delay = getReconnectDelay(connectionState.reconnectAttempts - 1);

  connectionState.reconnectTimeout = setTimeout(() => {
    void connect();
  }, delay);
}

/**
 * SSE接続を切断
 */
function disconnect(): void {
  if (!connectionState) return;

  if (connectionState.reconnectTimeout) {
    clearTimeout(connectionState.reconnectTimeout);
    connectionState.reconnectTimeout = null;
  }

  if (connectionState.abortController) {
    connectionState.abortController.abort();
    connectionState.abortController = null;
  }

  if (connectionState.reader) {
    connectionState.reader.cancel().catch(() => {
      // エラーは無視
    });
    connectionState.reader = null;
  }

  connectionState.isConnecting = false;
}

/**
 * 接続を明示的に確立（ログイン時に使用）
 * 既に接続が存在する場合は何もしない
 */
export function ensureConnection(): void {
  if (!connectionState) {
    connectionState = {
      reader: null,
      abortController: null,
      isConnecting: false,
      reconnectTimeout: null,
      handlers: new Map(),
      isExplicitlyConnected: false,
      reconnectAttempts: 0,
    };
  }

  // 既に接続中、または接続が存在する場合は明示的な接続としてマーク
  if (connectionState.isConnecting || connectionState.reader) {
    connectionState.isExplicitlyConnected = true;
    return;
  }

  // 明示的な接続としてマーク
  connectionState.isExplicitlyConnected = true;

  // 接続を確立
  void connect();
}

/**
 * 接続を明示的に切断（ログアウト時に使用）
 */
export function disconnectConnection(): void {
  if (connectionState) {
    // 明示的な接続フラグを解除
    connectionState.isExplicitlyConnected = false;
    // ハンドラーもクリア
    connectionState.handlers.clear();
    // 再接続試行回数もリセット
    connectionState.reconnectAttempts = 0;
  }
  disconnect();
}

