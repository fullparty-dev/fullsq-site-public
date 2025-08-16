import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { SecurityRequestLogger } from '@/lib/security/requestLogger';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: partyId } = await params;
    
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
      logger.security('Invalid token for party join', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    // パーティの存在確認
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      include: {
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
        }
      }
    });

    if (!party) {
      return NextResponse.json(
        { error: 'パーティが見つかりません' },
        { status: 404 }
      );
    }

    // パーティのステータスチェック
    if (party.status !== 'OPEN') {
      return NextResponse.json(
        { error: 'このパーティは参加を受け付けていません' },
        { status: 400 }
      );
    }

    // 既に参加しているかチェック
    const existingMember = party.members.find(member => member.userId === user.id);
    if (existingMember) {
      return NextResponse.json(
        { error: '既にこのパーティに参加しています' },
        { status: 400 }
      );
    }

    // パーティの満員チェック
    if (party.members.length >= party.maxMembers) {
      return NextResponse.json(
        { error: 'このパーティは満員です' },
        { status: 400 }
      );
    }

    // ホストは参加できない
    if (party.hostId === user.id) {
      return NextResponse.json(
        { error: 'ホストは参加できません' },
        { status: 400 }
      );
    }

    // パーティに参加
    const partyMember = await prisma.partyMember.create({
      data: {
        partyId: partyId,
        userId: user.id,
        joinedAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            displayID: true,
            name: true,
            avatarUrl: true
          }
        }
      }
    });

    // ユーザーのゲームプロフィールを更新
    await prisma.userGameProfile.update({
      where: { userId: user.id },
      data: {
        joinedPartyCount: {
          increment: 1
        },
        joinedPartyIds: {
          push: partyId
        },
        updatedAt: new Date().toISOString()
      }
    });

    // セキュリティログ
    SecurityRequestLogger.logDataAccess('INSERT', 'party_members', user.id, 1);
    
    // ユーザーアクションログ
    logger.userAction('party_joined', user.id, 'party', {
      partyId: partyId,
      gameTitle: party.gameTitle,
      hostId: party.hostId
    });

    return NextResponse.json({
      success: true,
      message: 'パーティに参加しました',
      member: {
        id: partyMember.id,
        userId: partyMember.userId,
        joinedAt: partyMember.joinedAt.toISOString(),
        user: partyMember.user
      }
    });

  } catch (error) {
    console.error('Party join error:', error);

    const errorResponse = {
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
