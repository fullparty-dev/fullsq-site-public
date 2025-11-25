import { NextRequest, NextResponse } from "next/server";

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { sendEventToUser } from "@/lib/realtime";
import { NotificationPriority } from "@/types/schema";

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const authenticatedUserId: string = user.id;
    userId = authenticatedUserId;

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      receiverId?: string;
      content?: string;
    }>(request, 'DM send');

    if (parseError) {
      return parseError;
    }

    const { receiverId, content } = body;

    if (!receiverId || !content?.trim()) {
      return NextResponse.json(
        { error: "receiverId and content are required" },
        { status: 400 }
      );
    }

    if (receiverId === authenticatedUserId) {
      return NextResponse.json(
        { error: "Cannot send message to yourself" },
        { status: 400 }
      );
    }

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });

    if (!receiver) {
      return NextResponse.json(
        { error: "Receiver not found" },
        { status: 404 }
      );
    }

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const created = await tx.directMessage.create({
        data: {
          senderId: authenticatedUserId,
          receiverId,
          content: content.trim(),
          sentAt: now,
        },
      });

      const userId1 = authenticatedUserId < receiverId ? authenticatedUserId : receiverId;
      const userId2 = authenticatedUserId < receiverId ? receiverId : authenticatedUserId;

      await tx.dMLog.upsert({
        where: {
          userId1_userId2: {
            userId1,
            userId2,
          },
        },
        create: {
          userId1,
          userId2,
          lastSentAt: now,
          lastReadAt: authenticatedUserId === receiverId ? now : null,
        },
        update: {
          lastSentAt: now,
        },
      });

      // 受信側ユーザー向けのDM通知を作成
      // 同じ送信者から短時間（5分以内）の未読通知があるかチェック
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      
      const existingNotification = await tx.notification.findFirst({
        where: {
          userId: receiverId,
          type: "dm_received",
          category: "dm",
          isRead: false,
          createdAt: {
            gte: fiveMinutesAgo,
          },
          metadata: {
            path: ["senderId"],
            equals: authenticatedUserId,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const senderRecord = await tx.user.findUnique({
        where: { id: authenticatedUserId },
        select: {
          name: true,
          displayID: true,
        },
      });

      const senderName = senderRecord?.name || "ユーザー";
      const senderDisplayId = senderRecord?.displayID || "";

      // displayIDが存在する場合はdisplayIDを使用、なければuserIdを使用（フォールバック）
      const dmLinkUrl = senderDisplayId && senderDisplayId.length > 0
        ? `/dm/${senderDisplayId}`
        : `/dm/${authenticatedUserId}`;

      let notification;
      
      if (existingNotification) {
        // 既存の通知を更新（件数を増やす）
        const existingMetadata = existingNotification.metadata as {
          senderId?: string;
          senderDisplayId?: string;
          messageCount?: number;
        };
        const messageCount = (existingMetadata?.messageCount || 1) + 1;
        
        const bodyText =
          senderDisplayId && senderDisplayId.length > 0
            ? `${senderName} (@${senderDisplayId}) から${messageCount}件のメッセージがあります`
            : `${senderName} から${messageCount}件のメッセージがあります`;

        notification = await tx.notification.update({
          where: { id: existingNotification.id },
          data: {
            body: bodyText,
            linkUrl: dmLinkUrl, // linkUrlも更新（displayIDが変更された場合に備えて）
            createdAt: now, // 最新のメッセージ時刻に更新
            metadata: {
              senderId: user.id,
              senderDisplayId,
              messageCount,
            },
          },
        });
      } else {
        // 新規通知を作成
        const bodyText =
          senderDisplayId && senderDisplayId.length > 0
            ? `${senderName} (@${senderDisplayId}) からメッセージが届いています`
            : `${senderName} からメッセージが届いています`;

        notification = await tx.notification.create({
          data: {
            userId: receiverId,
            type: "dm_received",
            title: "DMが届きました",
            body: bodyText,
            linkUrl: dmLinkUrl,
            priority: NotificationPriority.NORMAL,
            category: "dm",
            metadata: {
              senderId: user.id,
              senderDisplayId,
              messageCount: 1,
            },
            expiresAt: null,
          },
        });
      }

      return { message: created, notification };
    });

    const message = result.message;
    const notification = result.notification;

    // リアルタイムイベントを送信（受信者に）
    logger.userAction('dm_sent', authenticatedUserId, 'dm', {
      receiverId,
      messageId: message.id
    });

    // DMイベントを送信
    sendEventToUser(receiverId, {
      type: 'dm',
      data: {
        id: message.id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        content: message.content,
        sentAt: message.sentAt.toISOString(),
        isOwn: false
      }
    });

    // 通知イベントを送信（通知バッジの未読数を更新するため）
    sendEventToUser(receiverId, {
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

    return NextResponse.json({
      message: {
        id: message.id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        content: message.content,
        sentAt: message.sentAt.toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'send_dm'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);


