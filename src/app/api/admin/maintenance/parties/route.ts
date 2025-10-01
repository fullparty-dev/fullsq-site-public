import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

// メンテナンス時のパーティ論理削除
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
      logger.security('Unauthorized party maintenance access attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // アクティブなパーティを取得
    const activeParties = await prisma.party.findMany({
      where: {
        status: 'open',
        deletedAt: null
      },
      include: {
        members: true
      }
    });

    // パーティを論理削除（解散）
    const deletedParties = await prisma.party.updateMany({
      where: {
        status: 'open',
        deletedAt: null
      },
      data: {
        status: 'ended',
        deletedAt: new Date(),
        endedAt: new Date()
      }
    });

    // パーティメンバーを退出処理
    const leftMembers = await prisma.partyMember.updateMany({
      where: {
        leftAt: null,
        party: {
          status: 'ended',
          deletedAt: { not: null }
        }
      },
      data: {
        leftAt: new Date()
      }
    });

    // 管理者ログに記録
    logger.userAction('maintenance_party_cleanup', user.id, 'maintenance', {
      deletedPartiesCount: deletedParties.count,
      leftMembersCount: leftMembers.count,
      affectedPartyIds: activeParties.map(p => p.id),
      ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    });

    return NextResponse.json({
      success: true,
      data: {
        deletedParties: deletedParties.count,
        leftMembers: leftMembers.count,
        message: 'メンテナンスにより全パーティが解散されました'
      }
    });

  } catch (_error) {
    logger.error('Maintenance party cleanup error', _error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
