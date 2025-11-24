import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { sendEventToUser, sendEventToUsers } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';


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
      logger.security('Invalid token for party leave', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    // パーティの存在確認
    const party = await prisma.party.findFirst({
      where: { 
        id: partyId
      },
      include: {
        members: {
          select: {
            id: true,
            userId: true,
            joinedAt: true,
            leftAt: true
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

    // パーティメンバーとして参加しているかチェック
    const memberRecord = party.members.find(member => 
      member.userId === user.id && (member.leftAt === null || member.leftAt === undefined)
    );
    if (!memberRecord) {
      return NextResponse.json(
        { error: 'このパーティに参加していません' },
        { status: 400 }
      );
    }

    // アクティブメンバー数を計算
    const activeMembers = party.members?.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    ) || [];

    // メンバーの退出処理（成立済み・未成立に関わらず実行）
    const leftAtTime = new Date();
    await prisma.partyMember.update({
      where: { id: memberRecord.id },
      data: { leftAt: leftAtTime }
    });

    logger.database('UPDATE', 'party_members', { 
      userId: user.id, 
      recordCount: 1, 
      action: 'left',
      memberRecordId: memberRecord.id,
      leftAt: leftAtTime.toISOString()
    });

    // 退出後のアクティブメンバー数を再計算
    const remainingActiveMembers = activeMembers.filter(m => m.userId !== user.id);
    const remainingCount = remainingActiveMembers.length;

    // 成立済みパーティの場合はマッチ履歴を作成
    let requiresEvaluation = false;
    if (party.hasBeenEstablished) {
      // マッチ履歴レコードを作成（既に存在する場合はスキップ）
      await prisma.matchHistory.upsert({
        where: {
          partyId_userId: {
            partyId: partyId,
            userId: user.id
          }
        },
        create: {
          partyId: partyId,
          userId: user.id,
          gameTitle: party.gameTitle,
          startAt: party.startAt,
          endedAt: new Date()
        },
        update: {
          endedAt: new Date()
        }
      });

      logger.database('UPSERT', 'match_history', { userId: user.id, recordCount: 1, action: 'created' });
      requiresEvaluation = true;
    }

    // 最後のメンバーが退出する場合（パーティを解散）
    if (remainingCount === 0) {
      // 最後のメンバーが退出する場合は自分への通知も作成しない

      await prisma.party.update({
        where: { id: partyId },
        data: {
          partyStatus: 'closed',
          recruitmentStatus: null,
          terminationReason: 'disbanded',
          endedAt: new Date()
        }
      });

      logger.database('UPDATE', 'parties', { userId: user.id, recordCount: 1, action: 'disbanded' });
      logger.userAction('party_disbanded', user.id, 'party', {
        partyId: partyId,
        gameTitle: party.gameTitle,
        hostId: party.hostId,
        terminationReason: 'disbanded'
      });

      return NextResponse.json({
        success: true,
        message: 'パーティーを解散しました',
        action: 'disband',
        requiresEvaluation
      });
    }

    // ホストが退出する場合は、最古参メンバーをホストに昇格
    if (party.hostId === user.id) {
      // ホスト退出時の通知を作成（残っているメンバーのみ）
      if (remainingActiveMembers.length > 0) {
        // ユーザー情報を取得
        const userData = await prisma.user.findUnique({
          where: { id: user.id },
          select: { displayID: true, name: true }
        });

        const notificationPromises = remainingActiveMembers.map(member => {
          return prisma.notification.create({
            data: {
              userId: member.userId,
              type: 'party_host_left',
              title: 'ホストが退出しました',
              body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
              linkUrl: `/home`,
              metadata: {
                partyId,
                leftUserId: user.id,
                leftUserDisplayId: userData?.displayID,
                leftUserName: userData?.name
              }
            }
          });
        });

        await Promise.all(notificationPromises);
        logger.database('CREATE', 'notifications', { 
          userId: user.id, 
          recordCount: remainingActiveMembers.length, 
          action: 'party_host_left' 
        });
      }

      // 参加順でソートして最古参メンバーを取得
      const sortedRemainingMembers = remainingActiveMembers
        .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());

      const newHost = sortedRemainingMembers[0];

      // 新しいホストが存在する場合のみホスト権限移譲を実行
      if (newHost) {
        // ホスト権限を移譲（成立フラグは変更しない）
        await prisma.party.update({
          where: { id: partyId },
          data: { 
            hostId: newHost.userId
          }
        });

        logger.database('UPDATE', 'parties', { userId: user.id, recordCount: 1, action: 'host_transferred' });
        logger.userAction('host_transferred', user.id, 'party', {
          partyId: partyId,
          gameTitle: party.gameTitle,
          oldHostId: party.hostId,
          newHostId: newHost.userId
        });

        // ホスト変更をリアルタイムイベントで通知（残っているメンバー全員に）
        const remainingMemberIds = remainingActiveMembers.map(m => m.userId);
        if (remainingMemberIds.length > 0) {
          sendEventToUsers(remainingMemberIds, {
            type: 'party-update',
            data: {
              partyId,
              action: 'host_left',
              leftUserId: user.id,
              newHostId: newHost.userId
            }
          });

          // 成立済みパーティの場合はチャットに退出システムメッセージを送信
          if (party.hasBeenEstablished) {
            const leavingUser = await prisma.user.findUnique({
              where: { id: user.id },
              select: {
                id: true,
                name: true,
                displayID: true,
                avatarUrl: true,
              },
            });

            if (leavingUser) {
              const leftAtTime = new Date();
              const systemMessage: {
                id: string;
                type: "system";
                senderId: string;
                senderName: string;
                senderDisplayID: string;
                senderAvatarUrl: string | null;
                content: string;
                sentAt: string;
                systemEventType: "leave";
              } = {
                id: `leave-${memberRecord.id}-${leftAtTime.getTime()}`,
                type: "system",
                senderId: leavingUser.id,
                senderName: leavingUser.name,
                senderDisplayID: leavingUser.displayID,
                senderAvatarUrl: leavingUser.avatarUrl,
                content: `${leavingUser.name} (@${leavingUser.displayID}) が退出しました`,
                sentAt: leftAtTime.toISOString(),
                systemEventType: "leave",
              };

              sendEventToUsers(remainingMemberIds, {
                type: "party-chat",
                data: {
                  partyId,
                  message: systemMessage,
                },
              });
            }
          }
        }
      } else {
        // 新しいホストが存在しない場合（最後のメンバー）はパーティを解散
        await prisma.party.update({
          where: { id: partyId },
          data: {
            partyStatus: 'closed',
            recruitmentStatus: null,
            terminationReason: 'disbanded',
            endedAt: new Date()
          }
        });

        logger.database('UPDATE', 'parties', { userId: user.id, recordCount: 1, action: 'disbanded' });
        logger.userAction('party_disbanded', user.id, 'party', {
          partyId: partyId,
          gameTitle: party.gameTitle,
          hostId: party.hostId
        });

        return NextResponse.json({
          success: true,
          message: 'パーティーを解散しました',
          action: 'disband',
          requiresEvaluation
        });
      }

      return NextResponse.json({
        success: true,
        message: 'パーティーから退出しました（ホスト権限を移譲）',
        action: 'leave',
        requiresEvaluation
      });
    }

    // パーティの他のメンバーに通知を送信
    const notificationTargets = remainingActiveMembers;

    if (notificationTargets.length > 0) {
      // ユーザー情報を取得
      const userData = await prisma.user.findUnique({
        where: { id: user.id },
        select: { displayID: true, name: true }
      });

      const notificationPromises = notificationTargets.map(member => {
        return prisma.notification.create({
          data: {
            userId: member.userId,
            type: 'party_member_left',
            title: 'メンバーが退出しました',
            body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
            linkUrl: `/home`
          }
        });
      });

      const createdNotifications = await Promise.all(notificationPromises);
      
      // リアルタイムイベントを送信
      createdNotifications.forEach((notification) => {
        sendEventToUser(notification.userId, {
          type: 'notification',
          data: {
            id: notification.id,
            userId: notification.userId,
            type: notification.type,
            title: notification.title,
            body: notification.body,
            linkUrl: notification.linkUrl,
            isRead: notification.isRead,
            createdAt: notification.createdAt.toISOString(),
            priority: notification.priority,
            category: notification.category,
            metadata: notification.metadata,
            expiresAt: notification.expiresAt?.toISOString()
          }
        });
      });
      
      logger.database('CREATE', 'notifications', { 
        userId: user.id, 
        recordCount: notificationTargets.length, 
        action: 'party_member_left' 
      });
    }

    // 成立判定は参加時のみ行うため、退出時には成立フラグを変更しない

    // ユーザーのゲームプロフィールを更新（参加パーティ数をデクリメント）
    // 非同期で実行してレスポンスを高速化
    prisma.userGameProfile.findUnique({
      where: { userId: user.id }
    }).then(userGameProfile => {
      if (userGameProfile) {
        const updatedJoinedPartyIds = userGameProfile.joinedPartyIds.filter(id => id !== partyId);
        return prisma.userGameProfile.update({
          where: { userId: user.id },
          data: {
            joinedPartyIds: updatedJoinedPartyIds
          }
        });
      }
      return null;
    }).catch(() => {
      // エラーは無視
    });

    logger.userAction('party_left', user.id, 'party', {
      partyId: partyId,
      gameTitle: party.gameTitle,
      hostId: party.hostId
    });

    // リアルタイムイベントを送信（残っているメンバー全員に）
    const remainingMemberIds = remainingActiveMembers.map(m => m.userId);
    if (remainingMemberIds.length > 0) {
      // パーティ更新イベント
      sendEventToUsers(remainingMemberIds, {
        type: 'party-update',
        data: {
          partyId,
          action: 'member_left',
          leftUserId: user.id
        }
      });

      // 成立済みパーティの場合はチャットに退出システムメッセージを送信
      if (party.hasBeenEstablished) {
        const leavingUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            name: true,
            displayID: true,
            avatarUrl: true,
          },
        });

        if (leavingUser) {
          const systemMessage: {
            id: string;
            type: "system";
            senderId: string;
            senderName: string;
            senderDisplayID: string;
            senderAvatarUrl: string | null;
            content: string;
            sentAt: string;
            systemEventType: "leave";
          } = {
            id: `leave-${memberRecord.id}-${leftAtTime.getTime()}`,
            type: "system",
            senderId: leavingUser.id,
            senderName: leavingUser.name,
            senderDisplayID: leavingUser.displayID,
            senderAvatarUrl: leavingUser.avatarUrl,
            content: `${leavingUser.name} (@${leavingUser.displayID}) が退出しました`,
            sentAt: leftAtTime.toISOString(),
            systemEventType: "leave",
          };

          sendEventToUsers(remainingMemberIds, {
            type: "party-chat",
            data: {
              partyId,
              message: systemMessage,
            },
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'パーティーから退出しました',
      action: 'leave',
      requiresEvaluation
    });

  } catch (_error) {
    // パーティ退出エラー
    logger.error('Failed to leave party', _error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
