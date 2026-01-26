import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

// UIイベントを保存するAPIエンドポイント
// 認証はオプショナル（ログインしていないユーザーも追跡可能）
export async function POST(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得（オプショナル）
    let userId: string | null = null;
    const authHeader = request.headers.get('authorization');
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const supabase = createServerSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) {
        userId = user.id;
      }
    }

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      eventName?: string;
      eventData?: unknown;
      location?: string;
    }>(request, 'UI event');

    if (parseError) {
      return parseError;
    }

    const { 
      eventName,
      eventData,
      location
    } = body;

    // 必須フィールドの検証
    if (!eventName) {
      return NextResponse.json(
        { error: 'eventNameは必須です' },
        { status: 400 }
      );
    }

    // IPアドレスとUser-Agentを取得
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      null;
    const userAgent = request.headers.get('user-agent') || null;

    // UIイベントの保存
    const uiEvent = await prisma.uIEvent.create({
      data: {
        userId: userId,
        eventName,
        eventData: eventData || {},
        location: location || null,
        userAgent,
        ipAddress
      }
    });

    // ログ（開発環境のみ詳細ログ）
    if (process.env.NODE_ENV === 'development') {
      const logContext: Record<string, unknown> = {
        eventId: uiEvent.id,
        eventName
      };
      if (userId) {
        logContext.userId = userId;
      }
      logger.info('UI event saved', logContext);
    }

    return NextResponse.json({
      success: true,
      eventId: uiEvent.id
    }, { status: 201 });
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    
    // 詳細なエラー情報をコンソールに出力（開発環境）
    console.error('UI event save error - Full error:', {
      name: errorName,
      message: errorMessage,
      stack: errorStack,
      error: error,
      hasDatabaseUrl: !!process.env.DATABASE_URL
    });
    
    // Errorオブジェクトを作成してloggerに渡す
    const errorObj = error instanceof Error 
      ? error 
      : new Error(errorMessage);
    if (errorStack) {
      errorObj.stack = errorStack;
    }
    logger.error('UI event save error', errorObj, {
      originalError: error,
      hasDatabaseUrl: !!process.env.DATABASE_URL
    });
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? errorMessage : undefined,
        details: process.env.NODE_ENV === 'development' ? {
          name: errorName,
          hasDatabaseUrl: !!process.env.DATABASE_URL
        } : undefined
      },
      { status: 500 }
    );
  }
}

