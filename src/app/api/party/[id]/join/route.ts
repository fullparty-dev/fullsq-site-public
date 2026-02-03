import { NextRequest, NextResponse } from 'next/server';

import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { isPartyEstablished } from '@/lib/partyUtils';
import { prisma } from '@/lib/prisma';
import { sendEventToUser, sendEventToUsers } from '@/lib/realtime';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let userId: string | undefined;
  try {
    const { id: partyId } = await params;
    
    // リクエストボディからロール情報と仲間数を取得（オプショナル）
    let roles: string[] = [];
    let companionCount = 0;
    let companionRoles: Record<string, string[]> = {};
    const { body, error: parseError } = await parseJsonBody<{ roles?: string[]; companionCount?: number; companionRoles?: Record<string, string[]> }>(request, 'party join');
    if (parseError) {
      // リクエストボディが空または無効な場合は無視（エラーを返さない）
      roles = [];
      companionCount = 0;
      companionRoles = {};
    } else {
      roles = body?.roles || [];
      companionCount = body?.companionCount || 0;
      companionRoles = body?.companionRoles || {};
      // 仲間数のバリデーション
      if (companionCount < 0 || companionCount > 10) {
        companionCount = 0;
      }
    }
    
    // 認証済みユーザーを取得（route-interceptorで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    userId = user.id;

    // パーティの存在確認
    const party = await prisma.party.findFirst({
      where: { 
        id: partyId
      },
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
    if (party.partyStatus !== 'open') {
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

    // SoloSqマッチング待機中かチェック
    const waitingQueue = await prisma.soloSqMatchQueue.findFirst({
      where: {
        userId: user.id,
        status: 'waiting'
      }
    });

    if (waitingQueue) {
      return NextResponse.json(
        { 
          error: 'SoloSqマッチング待機中のため、通常のパーティに参加できません。先にマッチングをキャンセルしてください。',
          details: {
            queueId: waitingQueue.id
          }
        },
        { status: 400 }
      );
    }

    // 他のパーティに参加中かチェック（アクティブなパーティのみ）
    const otherActiveParties = await prisma.partyMember.findMany({
      where: {
        userId: user.id,
        leftAt: null,
        party: {
          partyStatus: 'open'  // アクティブなパーティのみ
        }
      },
      include: {
        party: {
          select: {
            id: true,
            gameTitle: true,
            hostId: true,
            partyStatus: true,
            recruitmentStatus: true,
            terminationReason: true
          }
        }
      }
    });

    // 現在のパーティ以外に参加中の場合
    const otherParties = otherActiveParties.filter(member => member.partyId !== partyId);

    if (otherParties.length > 0) {
      const otherParty = otherParties[0]!;
      const isHost = otherParty.party?.hostId === user.id;
      const partyType = isHost ? '主催している' : '参加している';
      
      return NextResponse.json(
        { 
          error: `既に他のパーティに${partyType}ため、このパーティに参加できません。先に既存のパーティから退出してください。`,
          details: {
            otherPartyId: otherParty.partyId,
            otherPartyGame: otherParty.party?.gameTitle,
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

    // トランザクション内で再チェックと参加処理をアトミックに実行
    let partyMember;
    try {
      partyMember = await prisma.$transaction(async (tx) => {
        // トランザクション内で再度チェック（レースコンディション対策）
        const activePartyMemberInTx = await tx.partyMember.findFirst({
          where: {
            userId: user.id,
            leftAt: null,
            party: {
              partyStatus: 'open',
              id: { not: partyId } // 現在のパーティ以外
            }
          },
          include: {
            party: {
              select: {
                id: true,
                gameTitle: true,
                hostId: true
              }
            }
          }
        });

        if (activePartyMemberInTx) {
          const isHost = activePartyMemberInTx.party?.hostId === user.id;
          const partyType = isHost ? '主催している' : '参加している';
          throw new Error(`既に他のパーティに${partyType}ため、このパーティに参加できません。先に既存のパーティから退出してください。`);
        }

        // SoloSqマッチング待機中か再チェック
        const waitingQueueInTx = await tx.soloSqMatchQueue.findFirst({
          where: {
            userId: user.id,
            status: 'waiting'
          }
        });

        if (waitingQueueInTx) {
          throw new Error('SoloSqマッチング待機中のため、通常のパーティに参加できません。先にマッチングをキャンセルしてください。');
        }

        // パーティの最新状態を取得（満員チェック）
        const partyInTx = await tx.party.findUnique({
          where: { id: partyId },
          include: {
            members: {
              where: {
                leftAt: null
              }
            }
          }
        });

        if (!partyInTx) {
          throw new Error('パーティが見つかりません');
        }

        if (partyInTx.partyStatus !== 'open') {
          throw new Error('このパーティは参加を受け付けていません');
        }

        // 仲間数を含めた総メンバー数を計算
        const totalMembersWithCompanions = partyInTx.members.length + companionCount;
        if (totalMembersWithCompanions > partyInTx.maxMembers) {
          throw new Error(`このパーティは残り${partyInTx.maxMembers - partyInTx.members.length}枠しかありません。`);
        }

        // 過去に参加していたが退出したユーザーの場合は既存レコードを更新、そうでなければ新規作成
        const existingLeftMember = await tx.partyMember.findFirst({
          where: {
            partyId: partyId,
            userId: user.id,
            leftAt: { not: null }
          }
        });

        let representativeMember;
        
        if (existingLeftMember) {
          // 退出済みのユーザーが再度参加する場合、leftAtをnullにリセット
          representativeMember = await tx.partyMember.update({
            where: { id: existingLeftMember.id },
            data: {
              leftAt: null,
              joinedAt: new Date(),
              roles: roles,
              isCompanion: false
            }
          });
        } else {
          // 初回参加の場合は新規作成（代表者）
          representativeMember = await tx.partyMember.create({
            data: {
              partyId: partyId,
              userId: user.id,
              joinedAt: new Date(),
              roles: roles,
              isCompanion: false
            }
          });
        }

        // 仲間がいる場合は、仲間のPartyMemberレコードを作成
        if (companionCount > 0) {
          const companionMembers = [];
          for (let i = 1; i <= companionCount; i++) {
            // 仲間の個別ロールがあれば使用、なければ代表者のロールを使用
            const companionRole = companionRoles[i.toString()] || companionRoles[i] || roles || [];
            companionMembers.push({
              partyId: partyId,
              userId: user.id, // 代表者のuserIdを再利用
              joinedAt: new Date(),
              roles: companionRole,
              isCompanion: true,
              representativeMemberId: representativeMember.id,
              companionIndex: i
            });
          }
          
          await tx.partyMember.createMany({
            data: companionMembers
          });
        }

        // 代表者のメンバー情報を返す（includeでuser情報も取得）
        return await tx.partyMember.findUnique({
          where: { id: representativeMember.id },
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
      });
    } catch (error) {
      // トランザクション内のエラーをキャッチして適切なレスポンスを返す
      if (error instanceof Error) {
        const message = process.env.NODE_ENV === 'development' ? error.message : '参加に失敗しました';
        return NextResponse.json(
          { error: message },
          { status: 400 }
        );
      }
      throw error; // 予期しないエラーは再スロー
    }

    // partyMemberがnullの場合はエラー
    if (!partyMember) {
      return NextResponse.json(
        { error: 'パーティメンバーの作成に失敗しました' },
        { status: 500 }
      );
    }

    // 参加後のメンバー数を計算して成立判定（新規参加者と仲間を含む）
    const currentActiveMembers = party.members.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    );
    const newActiveMemberCount = currentActiveMembers.length + 1 + companionCount; // 新規参加者と仲間を含む
    
    // 成立判定（変換前のParty型を使用）
    const partyEstablished = isPartyEstablished(party, newActiveMemberCount);
    
    // 成立した場合はhasBeenEstablishedをtrueに設定
    if (partyEstablished && !party.hasBeenEstablished) {
      const establishmentTime = new Date();
      await prisma.party.update({
        where: { id: partyId },
        data: { 
          hasBeenEstablished: true,
          establishedAt: establishmentTime
        }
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
        
        // リアルタイムイベントを送信
        establishmentNotifications.forEach((notification) => {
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

        // 成立をリアルタイムで通知（全メンバーにparty-updateイベントを送信）
        const allMemberIdsForUpdate = allMembersWithSelf.map(m => m.userId);
        sendEventToUsers(allMemberIdsForUpdate, {
          type: 'party-update',
          data: {
            partyId,
            action: 'party_established',
          }
        });

        // 成立をチャットにシステムメッセージとして送信
        const systemMessage: {
          id: string;
          type: "system";
          senderId: string;
          senderName: string;
          senderDisplayID: string;
          senderAvatarUrl: string | null;
          content: string;
          sentAt: string;
          systemEventType: "established";
        } = {
          id: `established-${partyId}-${establishmentTime.getTime()}`,
          type: "system",
          senderId: '', // システムメッセージなので空
          senderName: 'システム',
          senderDisplayID: '',
          senderAvatarUrl: null,
          content: 'パーティが成立しました！',
          sentAt: establishmentTime.toISOString(),
          systemEventType: "established",
        };

        sendEventToUsers(allMemberIdsForUpdate, {
          type: "party-chat",
          data: {
            partyId,
            message: systemMessage,
          },
        });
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
    }

    // ユーザーアクションログ
    logger.userAction('party_joined', user.id, 'party', {
      partyId: partyId,
      gameTitle: party.gameTitle,
      hostId: party.hostId
    });

    // リアルタイムイベントを送信（参加者全員に）
    const allMemberIds = [
      ...existingMembers.map(m => m.userId),
      user.id
    ];
    sendEventToUsers(allMemberIds, {
      type: 'party-update',
      data: {
        partyId,
        action: 'member_joined',
        member: {
          id: partyMember.id,
          userId: partyMember.userId,
          joinedAt: partyMember.joinedAt.toISOString(),
          user: partyMember.user
        }
      }
    });

    // 成立済みパーティの場合はチャットに参加システムメッセージを送信
    if (party.hasBeenEstablished) {
      // 代表者の参加メッセージ
      const representativeMessage: {
        id: string;
        type: "system";
        senderId: string;
        senderName: string;
        senderDisplayID: string;
        senderAvatarUrl: string | null;
        content: string;
        sentAt: string;
        systemEventType: "join";
      } = {
        id: `join-${partyMember.id}-${partyMember.joinedAt.getTime()}`,
        type: "system",
        senderId: partyMember.userId,
        senderName: partyMember.user.name,
        senderDisplayID: partyMember.user.displayID,
        senderAvatarUrl: partyMember.user.avatarUrl,
        content: `${partyMember.user.name} (@${partyMember.user.displayID}) が参加しました`,
        sentAt: partyMember.joinedAt.toISOString(),
        systemEventType: "join",
      };

      sendEventToUsers(allMemberIds, {
        type: "party-chat",
        data: {
          partyId,
          message: representativeMessage,
        },
      });

      // 仲間の参加メッセージ（companionCount > 0の場合）
      if (companionCount > 0) {
        // 仲間のPartyMemberレコードを取得
        const companions = await prisma.partyMember.findMany({
          where: {
            partyId: partyId,
            representativeMemberId: partyMember.id,
            isCompanion: true
          },
          orderBy: {
            companionIndex: 'asc'
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                displayID: true,
                avatarUrl: true
              }
            }
          }
        });

        // 各仲間の参加メッセージを送信
        for (const companion of companions) {
          const companionMessage: {
            id: string;
            type: "system";
            senderId: string;
            senderName: string;
            senderDisplayID: string;
            senderAvatarUrl: string | null;
            content: string;
            sentAt: string;
            systemEventType: "join";
          } = {
            id: `join-${companion.id}-${companion.joinedAt.getTime()}`,
            type: "system",
            senderId: companion.userId,
            senderName: `${partyMember.user.name}の仲間${companion.companionIndex}`,
            senderDisplayID: companion.user.displayID,
            senderAvatarUrl: companion.user.avatarUrl,
            content: `${partyMember.user.name}の仲間${companion.companionIndex} が参加しました`,
            sentAt: companion.joinedAt.toISOString(),
            systemEventType: "join",
          };

          sendEventToUsers(allMemberIds, {
            type: "party-chat",
            data: {
              partyId,
              message: companionMessage,
            },
          });
        }
      }
    } else {
      // 成立前でも参加メッセージを送信（代表者のみ）
      const systemMessage: {
        id: string;
        type: "system";
        senderId: string;
        senderName: string;
        senderDisplayID: string;
        senderAvatarUrl: string | null;
        content: string;
        sentAt: string;
        systemEventType: "join";
      } = {
        id: `join-${partyMember.id}-${partyMember.joinedAt.getTime()}`,
        type: "system",
        senderId: partyMember.userId,
        senderName: partyMember.user.name,
        senderDisplayID: partyMember.user.displayID,
        senderAvatarUrl: partyMember.user.avatarUrl,
        content: `${partyMember.user.name} (@${partyMember.user.displayID}) が参加しました`,
        sentAt: partyMember.joinedAt.toISOString(),
        systemEventType: "join",
      };

      sendEventToUsers(allMemberIds, {
        type: "party-chat",
        data: {
          partyId,
          message: systemMessage,
        },
      });

      // 仲間の参加メッセージ（companionCount > 0の場合）
      if (companionCount > 0) {
        // 仲間のPartyMemberレコードを取得
        const companions = await prisma.partyMember.findMany({
          where: {
            partyId: partyId,
            representativeMemberId: partyMember.id,
            isCompanion: true
          },
          orderBy: {
            companionIndex: 'asc'
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                displayID: true,
                avatarUrl: true
              }
            }
          }
        });

        // 各仲間の参加メッセージを送信
        for (const companion of companions) {
          const companionMessage: {
            id: string;
            type: "system";
            senderId: string;
            senderName: string;
            senderDisplayID: string;
            senderAvatarUrl: string | null;
            content: string;
            sentAt: string;
            systemEventType: "join";
          } = {
            id: `join-${companion.id}-${companion.joinedAt.getTime()}`,
            type: "system",
            senderId: companion.userId,
            senderName: `${partyMember.user.name}の仲間${companion.companionIndex}`,
            senderDisplayID: companion.user.displayID,
            senderAvatarUrl: companion.user.avatarUrl,
            content: `${partyMember.user.name}の仲間${companion.companionIndex} が参加しました`,
            sentAt: companion.joinedAt.toISOString(),
            systemEventType: "join",
          };

          sendEventToUsers(allMemberIds, {
            type: "party-chat",
            data: {
              partyId,
              message: companionMessage,
            },
          });
        }
      }
    }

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
    return handleApiError(error, request, userId, {
      action: 'party_join',
      partyId: await params.then(p => p.id)
    });
  }
}
