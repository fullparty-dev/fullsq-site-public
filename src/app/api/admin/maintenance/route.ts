import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { sendEventToAllUsers } from '@/lib/realtime';
import { createServerSupabaseClient } from '@/lib/supabase';

// メンテナンス情報取得
export async function GET(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized maintenance access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // メンテナンス情報を取得
    const maintenanceInfo = await prisma.maintenanceInfo.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: maintenanceInfo
    });

  } catch (_error) {
    logger.error('Maintenance info fetch error', _error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// メンテナンス情報更新
export async function POST(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized maintenance update attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { 
      isAnnouncement, 
      isMaintenance, 
      status, 
      startAt, 
      endAt, 
      message 
    } = body;

    // 既存のメンテナンス情報を無効化
    await prisma.maintenanceInfo.updateMany({
      where: {
        OR: [
          { isAnnouncement: true },
          { isMaintenance: true }
        ]
      },
      data: {
        isAnnouncement: false,
        isMaintenance: false
      }
    });

    // 新しいメンテナンス情報を作成
    const maintenanceInfo = await prisma.maintenanceInfo.create({
      data: {
        isAnnouncement,
        isMaintenance,
        status,
        startAt: startAt ? new Date(startAt) : null,
        endAt: endAt ? new Date(endAt) : null,
        message,
        createdBy: user.id
      }
    });

    // 管理者ログに記録
    logger.userAction('maintenance_updated', user.id, 'maintenance', {
      isAnnouncement,
      isMaintenance,
      status,
      startAt,
      endAt,
      message,
      ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    });

    // 全接続ユーザーにメンテナンス通知を送信
    try {
      sendEventToAllUsers({
        type: 'maintenance',
        data: {
          isMaintenance,
          isAnnouncement,
          status,
          startAt: maintenanceInfo.startAt?.toISOString() || null,
          endAt: maintenanceInfo.endAt?.toISOString() || null,
          message: maintenanceInfo.message
        }
      });
    } catch (error) {
      // SSE通知の送信に失敗してもメンテナンス設定は成功とする
      logger.error('Failed to send maintenance SSE notification', error as Error);
    }

    return NextResponse.json({
      success: true,
      data: maintenanceInfo
    });

  } catch (_error) {
    logger.error('Maintenance update error', _error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
