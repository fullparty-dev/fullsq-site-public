import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { convertGameIdsToRecord, convertVcIdsToRecord } from '@/types/schema';

export async function GET(request: NextRequest) {
  try {
    // クエリパラメータを取得
    const { searchParams } = new URL(request.url);
    const gameTitle = searchParams.get('gameTitle');
    const mode = searchParams.get('mode');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    // 基本クエリ
    const whereClause: {
      partyStatus: string;
      deletedAt: null;
      gameTitle?: string;
      type?: string;
      host: {
        account: {
          accountStatus: {
            not: string;
          };
        };
      };
    } = {
      partyStatus: 'open',
      deletedAt: null,
      host: {
        account: {
          accountStatus: {
            not: 'banned'
          }
        }
      }
    };
    
    // ゲームタイトルでフィルタリング
    if (gameTitle) {
      whereClause.gameTitle = gameTitle;
    }
    
    // モードでフィルタリング
    if (mode) {
      whereClause.type = mode;
    }
    
    // パーティ一覧を取得（BAN中のユーザーのパーティは除外、削除済みは除外）
    const parties = await prisma.party.findMany({
      where: whereClause,
      select: {
        id: true,
        hostId: true,
        gameTitle: true,
        type: true,
        startAt: true,
        isSoloSq: true,
        requireFull: true,
        maxMembers: true,
        acceptedDevices: true,
        rankRange: true,
        vcTool: true,
        message: true,
        createdAt: true,
        updatedAt: true,
        isFullConfirmed: true,
        partyStatus: true,
        recruitmentStatus: true,
        terminationReason: true,
        endedAt: true,
        isRated: true,
        hasBeenEstablished: true,
        deletedAt: true,
        styleTags: true,
        ageGroup: true,
        roles: true,
        members: {
          where: {
            leftAt: null // 退出していないメンバーのみ
          },
          select: {
            id: true,
            partyId: true,
            userId: true,
            joinedAt: true,
            leftAt: true,
            roles: true,
            isCompanion: true,
            companionIndex: true,
            representativeMemberId: true,
            user: {
              select: {
                id: true,
                displayID: true,
                name: true,
                avatarUrl: true,
                gameProfile: {
                  select: {
                    gameIds: true,
                    vcIds: true,
                  },
                },
              },
            },
          },
        },
        host: {
          select: {
            id: true,
            displayID: true,
            name: true,
            avatarUrl: true,
            gameProfile: {
              select: {
                gameIds: true,
                vcIds: true,
              },
            },
          },
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
    

    
    // レスポンス用のデータを整形
    const formattedParties = parties.map(party => ({
      id: party.id,
      hostId: party.hostId,
      gameTitle: party.gameTitle,
      type: party.type,
      startAt: party.startAt.toISOString(),
      requireFull: party.requireFull,
      maxMembers: party.maxMembers,
      isSoloSq: party.isSoloSq,
      acceptedDevices: party.acceptedDevices,
      rankRange: party.rankRange,
      vcTool: party.vcTool,
      message: party.message,
      createdAt: party.createdAt.toISOString(),
      updatedAt: party.updatedAt.toISOString(),
      isFullConfirmed: party.isFullConfirmed,
      partyStatus: party.partyStatus,
      recruitmentStatus: party.recruitmentStatus,
      terminationReason: party.terminationReason,
      endedAt: party.endedAt?.toISOString(),
      isRated: party.isRated,
      hasBeenEstablished: party.hasBeenEstablished,
      deletedAt: party.deletedAt?.toISOString(),
      styleTags: party.styleTags,
      ageGroup: party.ageGroup,
      roles: party.roles,
      host: {
        id: party.host.id,
        displayID: party.host.displayID,
        name: party.host.name,
        avatarUrl: party.host.avatarUrl,
        gameProfile: party.host.gameProfile ? {
          gameIds: convertGameIdsToRecord(party.host.gameProfile.gameIds),
          vcIds: convertVcIdsToRecord(party.host.gameProfile.vcIds)
        } : null
      },
      members: party.members.map(member => ({
        id: member.id,
        partyId: member.partyId,
        userId: member.userId,
        joinedAt: member.joinedAt.toISOString(),
        leftAt: member.leftAt?.toISOString() || null,
        roles: member.roles,
        isCompanion: member.isCompanion,
        companionIndex: member.companionIndex,
        representativeMemberId: member.representativeMemberId,
        user: {
          id: member.user.id,
          displayID: member.user.displayID,
          name: member.user.name,
          avatarUrl: member.user.avatarUrl,
          gameProfile: member.user.gameProfile ? {
            gameIds: convertGameIdsToRecord(member.user.gameProfile.gameIds),
            vcIds: convertVcIdsToRecord(member.user.gameProfile.vcIds)
          } : null
        }
      }))
    }));
    
    return NextResponse.json({
      success: true,
      parties: formattedParties,
      total: parties.length
    });
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    
    // 詳細なエラー情報をログに記録
    console.error('Failed to fetch parties - Full error:', {
      name: errorName,
      message: errorMessage,
      stack: errorStack,
      error: error
    });
    
    // Errorオブジェクトを作成してloggerに渡す
    const errorObj = error instanceof Error 
      ? error 
      : new Error(errorMessage);
    if (errorStack) {
      errorObj.stack = errorStack;
    }
    logger.error('Failed to fetch parties', errorObj, {
      originalError: error,
      hasDatabaseUrl: !!process.env.DATABASE_URL
    });
    
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: process.env.NODE_ENV === 'development' ? {
          message: errorMessage,
          name: errorName
        } : undefined
      },
      { status: 500 }
    );
  }
}
