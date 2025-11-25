import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

// specialFlags更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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
      logger.security('Unauthorized special flags update attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { id } = await params;
    
    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      specialFlags?: string[];
    }>(request, 'update special flags');

    if (parseError) {
      return parseError;
    }

    const { specialFlags } = body;

    // 対象ユーザーを取得
    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { account: true }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // specialFlagsを更新
    const updatedAccount = await prisma.userAccount.update({
      where: { userId: id },
      data: {
        specialFlags: specialFlags || []
      }
    });

    // 管理者ログに記録
    logger.userAction('special_flags_updated', user.id, 'user', {
      targetUserId: id,
      targetUserDisplayId: targetUser.displayID,
      oldSpecialFlags: targetUser.account?.specialFlags || [],
      newSpecialFlags: specialFlags || [],
      ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    });

    return NextResponse.json({
      success: true,
      data: {
        userId: id,
        specialFlags: updatedAccount.specialFlags
      }
    });

  } catch (_error) {
    logger.error('Special flags update error', _error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
