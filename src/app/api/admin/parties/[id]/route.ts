import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: partyId } = await params;

    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    // Supabaseでトークンを検証
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for admin party delete', {
        error: authError?.message,
        token: token.substring(0, 10) + '...',
        partyId
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // ユーザー情報を取得
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!dbUser || !dbUser.account || dbUser.account.role !== 'admin') {
      logger.security('Unauthorized admin party delete attempt', {
        userId: user.id,
        role: dbUser?.account?.role,
        partyId
      });
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // リクエストボディから削除理由を取得
    const { body, error: parseError } = await parseJsonBody<{
      reason?: string;
    }>(request, 'admin delete party');

    // JSONパースエラーは無視してデフォルト値を使用
    const reason = parseError ? '管理者による強制削除' : (body?.reason || '管理者による強制削除');

    // パーティ情報を取得
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      include: {
        host: {
          select: {
            id: true,
            displayID: true,
            name: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                displayID: true,
                name: true
              }
            }
          }
        },
        _count: {
          select: {
            members: true,
            chatMessages: true,
            matchHistory: true
          }
        }
      }
    });

    if (!party) {
      return NextResponse.json(
        { error: 'Party not found' },
        { status: 404 }
      );
    }

    // 状態管理: パーティを閉じてキャンセル状態にする
    await prisma.party.update({
      where: { id: partyId },
      data: {
        partyStatus: 'closed',
        recruitmentStatus: null,
        terminationReason: 'cancelled',
        endedAt: new Date()
      }
    });

    // 参加メンバーを退出処理
    const leftMembers = await prisma.partyMember.updateMany({
      where: {
        partyId: partyId,
        leftAt: null
      },
      data: {
        leftAt: new Date()
      }
    });

    // 管理者ログを記録
    await prisma.adminLog.create({
      data: {
        adminId: user.id,
        action: 'party_cancel',
        resource: 'party',
        resourceId: partyId,
        details: {
          partyInfo: {
            gameTitle: party.gameTitle,
            hostDisplayID: party.host.displayID,
            hostName: party.host.name,
            memberCount: party._count.members,
            chatMessageCount: party._count.chatMessages,
            matchHistoryCount: party._count.matchHistory,
            partyStatus: party.partyStatus,
            recruitmentStatus: party.recruitmentStatus,
            terminationReason: party.terminationReason,
            createdAt: party.createdAt,
            hasBeenEstablished: party.hasBeenEstablished
          },
          logicalDeleteData: {
            members: party._count.members,
            chatMessages: party._count.chatMessages,
            matchHistory: party._count.matchHistory,
            terminationReason: 'cancelled'
          }
        },
        reason,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown'
      }
    });

    logger.userAction('admin_party_cancel', user.id, 'party', {
      partyId,
      gameTitle: party.gameTitle,
      hostDisplayID: party.host.displayID,
      memberCount: party._count.members,
      chatMessageCount: party._count.chatMessages,
      matchHistoryCount: party._count.matchHistory,
      reason
    });

    logger.database('UPDATE', 'parties', { 
      adminId: user.id, 
      partyId, 
      recordCount: 1,
      action: 'cancelled',
      terminationReason: 'cancelled',
      leftMembersCount: leftMembers.count
    });

    return NextResponse.json({
      success: true,
      message: 'パーティをキャンセルしました',
      cancelledParty: {
        id: party.id,
        gameTitle: party.gameTitle,
        hostDisplayID: party.host.displayID,
        memberCount: party._count.members,
        chatMessageCount: party._count.chatMessages,
        matchHistoryCount: party._count.matchHistory,
        terminationReason: 'cancelled',
        leftMembersCount: leftMembers.count
      }
    });

  } catch (_error) {
    
    return NextResponse.json(
      { 
        error: 'Internal server error'
      },
      { status: 500 }
    );
  }
}
