import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { isPartyEstablished, convertPrismaPartyToParty } from '@/lib/partyUtils';
import { checkMaintenanceStatus } from '@/lib/maintenance-check';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: partyId } = await params;
    
    // リクエストボディからロール情報を取得（オプショナル）
    let roles = [];
    try {
      const body = await request.json();
      roles = body?.roles || [];
    } catch {
      // リクエストボディが空または無効な場合は無視
      roles = [];
    }
    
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
    if (party.status !== 'open') {
      return NextResponse.json(
        { error: 'このパーティは参加を受け付けていません' },
        { status: 400 }
      );
    }

    // 既に参加しているかチェック（leftAtがnullまたはundefinedのメンバーのみ）
    const existingMember = party.members.find(member => 
      member.userId === user.id && 
      (member.leftAt === null || member.leftAt === undefined)
    );
    if (existingMember) {
      return NextResponse.json(
        { error: '既にこのパーティに参加しています' },
        { status: 400 }
      );
    }

    // 他のパーティに参加中かチェック（アクティブなパーティのみ）
    const otherActiveParties = await prisma.partyMember.findMany({
      where: {
        userId: user.id,
        leftAt: null,
        party: {
          status: {
            not: 'ended'  // endedステータスのパーティは除外
          }
        }
      },
      include: {
        party: {
          select: {
            id: true,
            gameTitle: true,
            hostId: true,
            status: true
          }
        }
      }
    });

    // 現在のパーティ以外に参加中の場合
    const otherParties = otherActiveParties.filter(member => member.partyId !== partyId);

    if (otherParties.length > 0) {
      const otherParty = otherParties[0];
      const isHost = otherParty.party.hostId === user.id;
      const partyType = isHost ? '主催している' : '参加している';
      
      return NextResponse.json(
        { 
          error: `既に他のパーティに${partyType}ため、このパーティに参加できません。先に既存のパーティから退出してください。`,
          details: {
            otherPartyId: otherParty.partyId,
            otherPartyGame: otherParty.party.gameTitle,
            isHost: isHost
          }
        },
        { status: 400 }
      );
    }

    // パーティの満員チェック（leftAtがnullまたはundefinedのメンバーのみをカウント）
    const activeMembers = party.members.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    );
    if (activeMembers.length >= party.maxMembers) {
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

    // 過去に参加していたが退出したユーザーの場合は既存レコードを更新、そうでなければ新規作成
    let partyMember;
    const existingLeftMember = party.members.find(member => 
      member.userId === user.id && 
      member.leftAt !== null && 
      member.leftAt !== undefined
    );

    if (existingLeftMember) {
      // 退出済みのユーザーが再度参加する場合、leftAtをnullにリセット
      partyMember = await prisma.partyMember.update({
        where: { id: existingLeftMember.id },
        data: {
          leftAt: null,
          joinedAt: new Date(),
          roles: roles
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
    } else {
      // 初回参加の場合は新規作成
      partyMember = await prisma.partyMember.create({
        data: {
          partyId: partyId,
          userId: user.id,
          joinedAt: new Date(),
          roles: roles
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
    }

    // 参加後のメンバー数を計算して成立判定（新規参加者を含む）
    const currentActiveMembers = party.members.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    );
    const newActiveMemberCount = currentActiveMembers.length + 1; // 新規参加者を含む
    
    // 成立判定
    const convertedParty = convertPrismaPartyToParty(party);
    const partyEstablished = isPartyEstablished(convertedParty, newActiveMemberCount);
    
    // 成立した場合はhasBeenEstablishedをtrueに設定
    if (partyEstablished && !party.hasBeenEstablished) {
      await prisma.party.update({
        where: { id: partyId },
        data: { hasBeenEstablished: true }
      });

      // パーティ成立通知を全メンバーに送信（自分も含む）
      const allMembers = party.members.filter(member => 
        (member.leftAt === null || member.leftAt === undefined)
      );
      
      // 自分も含めて全メンバーに通知を送信
      const allMembersWithSelf = [...allMembers, { userId: user.id }];
      
      if (allMembersWithSelf.length > 0) {
        const establishmentNotificationPromises = allMembersWithSelf.map(member => {
          return prisma.notification.create({
            data: {
              userId: member.userId,
              type: 'party_established',
              title: 'パーティが成立しました！',
              body: 'パーティのメンバーが揃いました。ゲームを開始できます。',
              linkUrl: `/home`,
              category: 'party',
              priority: 3, // 高優先度
              createdAt: new Date(Date.now() + 1000), // 1秒後に作成時刻を設定
              metadata: {
                partyId,
                gameTitle: party.gameTitle,
                memberCount: allMembersWithSelf.length
              }
            }
          });
        });

        const establishmentNotifications = await Promise.all(establishmentNotificationPromises);
        console.log('パーティ成立通知作成完了:', establishmentNotifications.length, '件');
      }
    }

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

    // パーティの既存メンバーに通知を送信（新しく参加した人以外）
    const existingMembers = party.members.filter(member => 
      (member.leftAt === null || member.leftAt === undefined) && 
      member.userId !== user.id  // 新しく参加した人を除外
    );

    // ユーザー情報を取得
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { displayID: true, name: true }
    });

    // 既存メンバーに通知を送信
    if (existingMembers.length > 0) {
      const notificationPromises = existingMembers.map(member => {
        return prisma.notification.create({
          data: {
            userId: member.userId,
            type: 'party_member_joined',
            title: '新しいメンバーが参加しました',
            body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティに参加しました`,
            linkUrl: `/home`,
            category: 'party',
            priority: 2, // 通常優先度（成立通知より低い）
            metadata: {
              partyId,
              joinedUserId: user.id,
              joinedUserDisplayId: userData?.displayID,
              joinedUserName: userData?.name
            }
          }
        });
      });

      const createdNotifications = await Promise.all(notificationPromises);
      console.log('通知作成完了:', createdNotifications.length, '件');
      createdNotifications.forEach(notification => {
        console.log('作成された通知:', {
          id: notification.id,
          userId: notification.userId,
          title: notification.title,
          type: notification.type
        });
      });
    }

    // セキュリティログ
    logger.database('INSERT', 'party_members', { userId: user.id, recordCount: 1 });
    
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
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
