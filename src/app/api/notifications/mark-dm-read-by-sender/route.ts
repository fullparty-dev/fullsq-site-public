import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    // 認証チェック
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for mark DM notifications as read by sender', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      const body: { error: string; details?: string } = { error: 'Invalid token' };
      if (process.env.NODE_ENV === 'development' && authError?.message) {
        body.details = authError.message;
      }
      return NextResponse.json(body, { status: 401 });
    }

    // リクエストボディから送信者IDを取得
    const { body, error: parseError } = await parseJsonBody<{
      senderId?: string;
    }>(request, 'mark DM read by sender');

    if (parseError) {
      return parseError;
    }

    const { senderId } = body;

    if (!senderId) {
      return NextResponse.json(
        { error: 'senderId is required' },
        { status: 400 }
      );
    }

    // その送信者からの未読DM通知を全て既読にする
    const result = await prisma.notification.updateMany({
      where: {
        userId: user.id,
        type: 'dm_received',
        category: 'dm',
        isRead: false,
        metadata: {
          path: ['senderId'],
          equals: senderId,
        },
      },
      data: {
        isRead: true,
      },
    });

    // ユーザーアクションログ
    logger.userAction('notifications_marked_dm_read_by_sender', user.id, 'notification', {
      senderId,
      updatedCount: result.count
    });

    return NextResponse.json({
      success: true,
      message: `${result.count}件の通知を既読にしました`,
      updatedCount: result.count
    });

  } catch (_error) {
    logger.error('Failed to mark DM notifications as read by sender', _error as Error);

    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}


