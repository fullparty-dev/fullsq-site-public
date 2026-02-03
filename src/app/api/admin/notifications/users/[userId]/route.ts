import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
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
      logger.security('Unauthorized admin notifications user access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { userId } = await params;

    // ユーザーが存在するか確認
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayID: true,
        name: true
      }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const isRead = searchParams.get('isRead');
    const category = searchParams.get('category');
    const type = searchParams.get('type');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // ページネーション設定
    const skip = (page - 1) * limit;

    // フィルタ条件の構築
    const where: {
      userId: string;
      OR: Array<{ expiresAt: null } | { expiresAt: { gt: Date } }>;
      isRead?: boolean;
      category?: string;
      type?: string;
      createdAt?: { gte?: Date; lte?: Date };
    } = {
      userId,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } }
      ]
    };

    if (isRead !== null && isRead !== '') {
      where.isRead = isRead === 'true';
    }

    if (category) {
      where.category = category;
    }

    if (type) {
      where.type = type;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    // 通知一覧の取得
    const [notifications, totalCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: [
          { createdAt: 'desc' },
          { priority: 'desc' }
        ],
        skip,
        take: limit
      }),
      prisma.notification.count({ where })
    ]);

    // データアクセスログ
    logger.database('SELECT', 'notifications', { 
      userId: user.id, 
      targetUserId: userId,
      recordCount: notifications.length 
    });

    return NextResponse.json({
      user: {
        id: targetUser.id,
        displayID: targetUser.displayID,
        name: targetUser.name
      },
      notifications: notifications.map(notification => ({
        id: notification.id,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        linkUrl: notification.linkUrl,
        isRead: notification.isRead,
        createdAt: notification.createdAt.toISOString(),
        priority: notification.priority,
        category: notification.category,
        metadata: notification.metadata,
        expiresAt: notification.expiresAt?.toISOString()
      })),
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (_error) {
    logger.error('Failed to fetch user notifications', _error as Error);
    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}


