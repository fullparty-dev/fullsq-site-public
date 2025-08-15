import { NextRequest, NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 パーティ一覧取得開始');
    
    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const gameTitle = searchParams.get('gameTitle');
    const mode = searchParams.get('mode');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    console.log('📋 検索条件:', { gameTitle, mode, limit });
    
    // 基本クエリ
    const whereClause: {
      status: string;
      deletedAt: null;
      gameTitle?: string;
      type?: string;
    } = {
      status: 'OPEN',
      deletedAt: null
    };
    
    // ゲームタイトルでフィルタリング
    if (gameTitle) {
      whereClause.gameTitle = gameTitle;
    }
    
    // モードでフィルタリング
    if (mode) {
      const modeTypeMapping: { [key: string]: string } = {
        'casual': 'CASUAL',
        'rank': 'RANK',
        'other': 'OTHER'
      };
      const expectedType = modeTypeMapping[mode];
      if (expectedType) {
        whereClause.type = expectedType;
      }
      console.log('🎯 モードフィルター:', { mode, expectedType });
    }
    
    console.log('🔍 検索条件:', whereClause);
    
    // 全パーティを取得してデバッグ
    const allParties = await prisma.party.findMany({
      include: {
        members: {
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
        }
      }
    });
    console.log('🔍 全パーティ:', allParties.map(p => ({ id: p.id, gameTitle: p.gameTitle, type: p.type, status: p.status })));
    
    // パーティ一覧を取得
    const parties = await prisma.party.findMany({
      where: whereClause,
      include: {
        members: {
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
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
    
    console.log(`✅ パーティ一覧取得完了: ${parties.length}件`);
    
    // レスポンス用のデータを整形
    const formattedParties = parties.map(party => ({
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
      deletedAt: party.deletedAt?.toISOString(),
      styleTags: party.styleTags,
      ageGroup: party.ageGroup,
      roles: party.roles,
      members: party.members.map(member => ({
        id: member.user.id,
        displayID: member.user.displayID,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl
      }))
    }));
    
    return NextResponse.json({
      success: true,
      parties: formattedParties,
      total: parties.length
    });
    
  } catch (error) {
    console.error('❌ パーティ一覧取得エラー:', error);
    logger.error('Failed to fetch parties', error as Error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
