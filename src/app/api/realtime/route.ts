import { NextRequest } from 'next/server';

import { logger } from '@/lib/logger';
import { registerConnection, removeConnection } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';

/**
 * SSE（Server-Sent Events）エンドポイント
 * 
 * リアルタイム通知を配信します
 */
export async function GET(request: NextRequest) {
  // 認証チェック
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response('Unauthorized', { status: 401 });
  }

  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);

  if (authError || !user) {
    logger.security('Invalid token for SSE connection', {
      error: authError?.message,
      userAgent: request.headers.get('user-agent')
    });
    return new Response('Unauthorized', { status: 401 });
  }

  const userId = user.id;

  // SSEストリームを作成
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
  
  const stream = new ReadableStream({
    start(controller) {
      controllerRef = controller;
      
      // 接続を登録
      registerConnection(userId, controller);

      // 接続確認メッセージを送信
      const encoder = new TextEncoder();
      const welcomeMessage = `event: connected\ndata: ${JSON.stringify({ userId, timestamp: new Date().toISOString() })}\n\n`;
      controller.enqueue(encoder.encode(welcomeMessage));

      logger.userAction('sse_connected', userId, 'realtime', {
        userAgent: request.headers.get('user-agent')
      });

      // 接続が閉じられた時の処理
      request.signal.addEventListener('abort', () => {
        if (controllerRef) {
          removeConnection(userId, controllerRef);
          controllerRef = null;
        }
        logger.userAction('sse_disconnected', userId, 'realtime', {});
        try {
          controller.close();
        } catch {
          // 既に閉じられている場合は無視
        }
      });
    },
    cancel() {
      // 接続がキャンセルされた時の処理
      if (controllerRef) {
        removeConnection(userId, controllerRef);
        controllerRef = null;
      }
      logger.userAction('sse_cancelled', userId, 'realtime', {});
    }
  });

  // SSEレスポンスを返す
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Nginxのバッファリングを無効化
    },
  });
}

