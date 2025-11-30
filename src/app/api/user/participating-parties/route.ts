import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { prisma } from '@/lib/prisma';
import { convertGameIdsToRecord, convertVcIdsToRecord } from '@/types/schema';

async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    userId = user.id;

    // ユーザーが現在参加しているパーティを取得（最適化済み）
    // ホストとメンバーで分けて取得
    // 代表者制では、同じuserIdで複数のレコード（代表者+仲間）があるため、
    // メンバーとして参加している場合は代表者（isCompanion=false）を探す
    const participatingParties = await prisma.party.findMany({
      where: {
        OR: [
          { hostId: user.id }, // ホストとして参加
          { 
            members: {
              some: {
                userId: user.id,
                leftAt: null, // 退出していないメンバーのみ
                isCompanion: false // 代表者のみ（仲間は除外）
              }
            }
          } // メンバーとして参加（代表者のみ）
        ],
        partyStatus: 'open',
        deletedAt: null // 削除されていないパーティのみ
      },
      include: {
        members: {
          // 全メンバーを取得（leftAtでフィルタリングしない - ホスト判定で使用するため）
          where: {
            leftAt: null // 退出していないメンバーのみ
          },
          include: {
            user: {
              select: {
                id: true,
                displayID: true,
                name: true,
                avatarUrl: true,
                // gameProfileの詳細情報は必要最小限に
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
      }
    });
    
    // ホストの場合も退出済みかチェック
    const activeParties = participatingParties.filter(party => {
      // メンバーとして参加している場合は既にleftAtでフィルタ済み
      if (party.hostId !== user.id) {
        return true; // メンバーとして参加 → OK
      }
      
      // ホストの場合：membersテーブルに自分のレコード（代表者）があり、leftAt = null か確認
      // 代表者制では、同じuserIdで複数のレコード（代表者+仲間）があるため、代表者（isCompanion=false）を探す
      const myRepresentativeRecord = party.members.find(m => m.userId === user.id && !m.isCompanion);
      
      // 代表者レコードがない場合でも、ホストとして作成したパーティは表示する
      // （パーティ作成直後で代表者レコードがまだ作成されていない可能性がある）
      if (!myRepresentativeRecord) {
        // ホストとして作成したパーティは常に表示
        return true;
      }
      
      // 代表者レコードがあり、leftAtがnull = アクティブ
      // membersは既にleftAt: nullでフィルタリング済みなので、ここに来る場合は常にアクティブ
      return true;
    });

    return NextResponse.json({
      success: true,
      parties: activeParties.map(party => ({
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
        partyStatus: party.partyStatus,
        recruitmentStatus: party.recruitmentStatus,
        terminationReason: party.terminationReason,
        endedAt: party.endedAt?.toISOString(),
        isRated: party.isRated,
        hasBeenEstablished: party.hasBeenEstablished,
        establishedAt: party.establishedAt?.toISOString() || null,
        isSoloSq: party.isSoloSq,
        deletedAt: party.deletedAt?.toISOString(),
        styleTags: party.styleTags,
        ageGroup: party.ageGroup,
        roles: party.roles,
        isHost: party.hostId === user.id,
        memberCount: party.members.length,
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
      }))
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'fetch_participating_parties'
    });
  }
}

// 自動制限適用でエクスポート
export const GET = withAutoRestrictions(handleGET);
