/**
 * グローバルなSSE接続管理
 * 複数のコンポーネントで1つの接続を共有
 */

import { getAuthToken } from "@/lib/auth";

type RealtimeEventType = "notification" | "party-update" | "dm" | "match" | "connected";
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
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] No active connection, starting connection...");
    void connect();
  } else {
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Connection status:", {
      hasReader: !!connectionState.reader,
      isConnecting: connectionState.isConnecting,
      handlerCount: connectionState.handlers.size
    });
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
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Connection already in progress, skipping...");
    return;
  }

  if (connectionState.reader) {
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Connection already exists, skipping...");
    return;
  }

  connectionState.isConnecting = true;

  try {
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Attempting to connect...");
    const token = await getAuthToken();
    if (!token) {
      // eslint-disable-next-line no-console
      console.warn("[RealtimeClient] No auth token available");
      connectionState.isConnecting = false;
      return;
    }

    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Auth token obtained, connecting to SSE endpoint...");

    // 既存の接続を閉じる
    if (connectionState.abortController) {
      connectionState.abortController.abort();
    }

    const abortController = new AbortController();
    connectionState.abortController = abortController;

    const url = `/api/realtime`;
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Fetching:", url);
    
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
          // 意図的な中断（Fast Refreshなど）は正常な動作なので、デバッグログのみ
          // eslint-disable-next-line no-console
          console.log("[RealtimeClient] Fetch aborted (likely due to Fast Refresh or component unmount)");
          return; // エラーを再スローせずに終了
        }
        // その他のエラーはエラーログに出力
        // eslint-disable-next-line no-console
        console.error("[RealtimeClient] Fetch failed:", {
          name: fetchError.name,
          message: fetchError.message,
        });
      }
      throw fetchError; // 上位のcatchブロックで処理
    }

    if (!response.ok) {
      // eslint-disable-next-line no-console
      console.error("[RealtimeClient] Failed to connect:", response.status);
      connectionState.isConnecting = false;
      // 再接続を試みる（最大試行回数をチェック）
      scheduleReconnect();
      return;
    }

    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Connected successfully");

    const reader = response.body?.getReader();
    if (!reader) {
      // eslint-disable-next-line no-console
      console.error("[RealtimeClient] No reader available");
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
        // eslint-disable-next-line no-console
        console.log("[RealtimeClient] Stream closed");
        connectionState.reader = null;
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      // バッファサイズの制限（メモリリーク防止）
      if (buffer.length > MAX_BUFFER_SIZE) {
        // eslint-disable-next-line no-console
        console.warn(`[RealtimeClient] Buffer size exceeded ${MAX_BUFFER_SIZE} bytes, truncating...`);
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
            // eslint-disable-next-line no-console
            console.log("[RealtimeClient] Received event:", eventType, data);

            // すべてのハンドラーにイベントを配信
            const handlers = connectionState.handlers.get(
              eventType as RealtimeEventType
            );
            if (handlers) {
              handlers.forEach((handler) => {
                try {
                  handler(data);
                } catch (error) {
                  // eslint-disable-next-line no-console
                  console.error(
                    "[RealtimeClient] Handler error:",
                    error,
                    eventType
                  );
                }
              });
            }
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error("[RealtimeClient] Failed to parse event data:", error, {
              eventType,
              eventData,
            });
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
    
    // エラーの詳細をログに出力
    if (error instanceof Error) {
      // eslint-disable-next-line no-console
      console.error("[RealtimeClient] Connection error:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
    } else {
      // eslint-disable-next-line no-console
      console.error("[RealtimeClient] Connection error:", error);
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
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] No handlers registered, skipping reconnect");
    return;
  }

  // 最大試行回数を超えた場合は再接続を停止
  if (connectionState.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    // eslint-disable-next-line no-console
    console.error(
      `[RealtimeClient] Maximum reconnect attempts (${MAX_RECONNECT_ATTEMPTS}) reached. Please refresh the page.`
    );
    return;
  }

  // 再接続試行回数をインクリメント
  connectionState.reconnectAttempts++;
  const delay = getReconnectDelay(connectionState.reconnectAttempts - 1);

  // eslint-disable-next-line no-console
  console.log(
    `[RealtimeClient] Scheduling reconnect attempt ${connectionState.reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} in ${delay}ms...`
  );

  connectionState.reconnectTimeout = setTimeout(() => {
    // eslint-disable-next-line no-console
    console.log(`[RealtimeClient] Attempting reconnect (attempt ${connectionState?.reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`);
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
    // eslint-disable-next-line no-console
    console.log("[RealtimeClient] Connection already exists or in progress, marking as explicit");
    connectionState.isExplicitlyConnected = true;
    return;
  }

  // 明示的な接続としてマーク
  connectionState.isExplicitlyConnected = true;

  // 接続を確立
  // eslint-disable-next-line no-console
  console.log("[RealtimeClient] Ensuring connection from AuthProvider...");
  void connect();
}

/**
 * 接続を明示的に切断（ログアウト時に使用）
 */
export function disconnectConnection(): void {
  // eslint-disable-next-line no-console
  console.log("[RealtimeClient] Disconnecting connection from AuthProvider...");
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

