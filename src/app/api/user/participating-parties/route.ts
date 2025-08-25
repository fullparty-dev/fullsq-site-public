import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { PARTY_STATUS_OPEN } from '@/lib/constants/masterData';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 参加中パーティ取得開始');
    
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
      console.log('❌ 認証エラー:', authError?.message);
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    console.log('✅ 認証成功:', user.id);

    // ユーザーが参加しているパーティを取得
    const participatingParties = await prisma.party.findMany({
      where: {
        OR: [
          { hostId: user.id }, // ホストとして参加
          { 
            members: {
              some: {
                userId: user.id
              }
            }
          } // メンバーとして参加
        ],
        status: PARTY_STATUS_OPEN,
        deletedAt: null
      },
      include: {
        members: {
          include: {
            user: {
              include: {
                gameProfile: {
                  include: {
                    gameIds: true,
                    vcIds: true,
                  },
                }
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`✅ 参加中パーティ取得完了: ${participatingParties.length}件`);

    // デバッグ用：パーティデータの詳細をログ出力
    participatingParties.forEach(party => {
      console.log('📊 パーティデータ詳細:', {
        partyId: party.id,
        hasBeenEstablished: party.hasBeenEstablished,
        activeMemberCount: party.members.filter(m => !m.leftAt).length
      });
    });

    // レスポンス用のデータを整形
    const formattedParties = participatingParties.map(party => ({
      id: party.id,
      hostId: party.hostId,
      gameTitle: party.gameTitle,
      type: party.type,
      startAt: party.startAt.toISOString(),
      requireFull: party.requireFull,
      maxMembers: party.maxMembers,
      acceptedDevices: party.acceptedDevices,
      rankRange: party.rankRange,
      vcTool: party.vcTool,
      message: party.message,
      createdAt: party.createdAt.toISOString(),
      updatedAt: party.updatedAt.toISOString(),
      isFullConfirmed: party.isFullConfirmed,
      status: party.status,
      endedAt: party.endedAt?.toISOString(),
      isRated: party.isRated,
      hasBeenEstablished: party.hasBeenEstablished,
      deletedAt: party.deletedAt?.toISOString(),
      styleTags: party.styleTags,
      ageGroup: party.ageGroup,
      roles: party.roles,
      members: party.members.map(member => ({
        id: member.user.id,
        displayID: member.user.displayID,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl,
                  gameProfile: member.user.gameProfile ? {
            gameIds: member.user.gameProfile.gameIds,
            vcIds: member.user.gameProfile.vcIds
          } : null
      }))
    }));

    // デバッグ用：レスポンスデータの詳細をログ出力
    formattedParties.forEach(party => {
      console.log('📊 レスポンスデータ詳細:', {
        partyId: party.id,
        hasBeenEstablished: party.hasBeenEstablished,
        activeMemberCount: party.members?.length || 0
      });
    });

    return NextResponse.json({
      success: true,
      parties: formattedParties,
      total: participatingParties.length
    });

  } catch (error) {
    console.error('❌ 参加中パーティ取得エラー:', error);
    logger.error('Failed to fetch participating parties', error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
