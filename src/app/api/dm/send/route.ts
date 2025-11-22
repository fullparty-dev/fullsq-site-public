import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { sendEventToUser } from "@/lib/realtime";
import { createServerSupabaseClient } from "@/lib/supabase";
import { NotificationPriority } from "@/types/schema";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const supabase = createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      logger.security("Invalid token used for DM send", {
        userAgent: request.headers.get("user-agent"),
      });
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON format" },
        { status: 400 }
      );
    }

    const { receiverId, content } = body as {
      receiverId?: string;
      content?: string;
    };

    if (!receiverId || !content?.trim()) {
      return NextResponse.json(
        { error: "receiverId and content are required" },
        { status: 400 }
      );
    }

    if (receiverId === user.id) {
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
          senderId: user.id,
          receiverId,
          content: content.trim(),
          sentAt: now,
        },
      });

      const userId1 = user.id < receiverId ? user.id : receiverId;
      const userId2 = user.id < receiverId ? receiverId : user.id;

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
          lastReadAt: user.id === receiverId ? now : null,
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
            equals: user.id,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const senderRecord = await tx.user.findUnique({
        where: { id: user.id },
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
        : `/dm/${user.id}`;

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
    logger.userAction('dm_sent', user.id, 'dm', {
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
    logger.error("DM send error", error as Error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


