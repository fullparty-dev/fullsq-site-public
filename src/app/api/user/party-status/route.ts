import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';
const PARTY_STATUS_OPEN = 'open' as const;

export async function GET(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証確認
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      const body: { error: string; details?: string } = { error: 'Invalid token' };
      if (process.env.NODE_ENV === 'development' && authError?.message) {
        body.details = authError.message;
      }
      return NextResponse.json(body, { status: 401 });
    }

    // ユーザーが現在参加しているパーティを取得
    const participatingParty = await prisma.party.findFirst({
      where: {
        OR: [
          { hostId: user.id }, // ホストとして参加
          { 
            members: {
              some: {
                userId: user.id,
                leftAt: null // 退出していないメンバーのみ
              }
            }
          } // メンバーとして参加
        ],
        partyStatus: PARTY_STATUS_OPEN
      },
      include: {
        members: {
          where: {
            leftAt: null
          },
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

    return NextResponse.json({
      success: true,
      data: {
        isParticipating: !!participatingParty,
        party: participatingParty ? {
          id: participatingParty.id,
          gameTitle: participatingParty.gameTitle,
          isHost: participatingParty.hostId === user.id,
          memberCount: participatingParty.members.length,
          maxMembers: participatingParty.maxMembers
        } : null
      }
    });

  } catch (_error) {
    logger.error('Error checking party status', _error instanceof Error ? _error : new Error(String(_error)));
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
