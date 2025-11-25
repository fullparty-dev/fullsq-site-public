import { NextRequest, NextResponse } from "next/server";

import { parseJsonBody } from "@/lib/api-helpers";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { sendEventToUsers } from "@/lib/realtime";
import { createServerSupabaseClient } from "@/lib/supabase";
import { NotificationPriority } from "@/types/schema";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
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
      logger.security("Invalid token used for party chat send", {
        userAgent: request.headers.get("user-agent"),
      });
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    const partyId = params.id;

    if (!partyId) {
      return NextResponse.json(
        { error: "Party ID is required" },
        { status: 400 }
      );
    }

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      content?: string;
    }>(request, 'party chat send');

    if (parseError) {
      return parseError;
    }

    const { content } = body;

    if (!content?.trim()) {
      return NextResponse.json(
        { error: "content is required" },
        { status: 400 }
      );
    }

    // パーティの存在確認とメンバー確認
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      select: {
        id: true,
        hasBeenEstablished: true,
        gameTitle: true,
        members: {
          where: {
            userId: user.id,
            leftAt: null,
          },
        },
      },
    });

    if (!party) {
      return NextResponse.json(
        { error: "Party not found" },
        { status: 404 }
      );
    }

    // 成立前でもチャット送信可能（メンバー同士のコミュニケーションを促進）

    // メンバーでない場合は送信不可
    if (party.members.length === 0) {
      return NextResponse.json(
        { error: "You are not a member of this party" },
        { status: 403 }
      );
    }

    const now = new Date();

    // メッセージを作成
    const message = await prisma.partyChatMessage.create({
      data: {
        partyId,
        senderId: user.id,
        content: content.trim(),
        sentAt: now,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            displayID: true,
            avatarUrl: true,
          },
        },
      },
    });

    // パーティの全アクティブメンバーを取得（自分を除く）
    const allActiveMembers = await prisma.partyMember.findMany({
      where: {
        partyId,
        leftAt: null,
        userId: {
          not: user.id,
        },
      },
      select: {
        userId: true,
      },
    });

    const memberIds = allActiveMembers.map((m) => m.userId);

    // 送信者情報を取得
    const senderRecord = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        displayID: true,
      },
    });

    const senderName = senderRecord?.name || "ユーザー";
    const senderDisplayId = senderRecord?.displayID || "";

    // 通知を作成（各メンバーに）
    const notificationPromises = memberIds.map(async (memberId) => {
      // 同じパーティで短時間（5分以内）の未読通知があるかチェック
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

      const existingNotification = await prisma.notification.findFirst({
        where: {
          userId: memberId,
          type: "party_chat_message",
          category: "party",
          isRead: false,
          createdAt: {
            gte: fiveMinutesAgo,
          },
          metadata: {
            path: ["partyId"],
            equals: partyId,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const bodyText =
        senderDisplayId && senderDisplayId.length > 0
          ? `${senderName} (@${senderDisplayId}) がパーティチャットでメッセージを送信しました`
          : `${senderName} がパーティチャットでメッセージを送信しました`;

      if (existingNotification) {
        // 既存の通知を更新（件数を増やす）
        const existingMetadata = existingNotification.metadata as {
          partyId?: string;
          messageCount?: number;
        };
        const messageCount = (existingMetadata?.messageCount || 1) + 1;

        return await prisma.notification.update({
          where: { id: existingNotification.id },
          data: {
            body: `${messageCount}件の新しいメッセージがあります`,
            createdAt: now,
            metadata: {
              partyId,
              messageCount,
            },
          },
        });
      } else {
        // 新規通知を作成
        return await prisma.notification.create({
          data: {
            userId: memberId,
            type: "party_chat_message",
            title: "パーティチャット",
            body: bodyText,
            linkUrl: `/home`,
            priority: NotificationPriority.NORMAL,
            category: "party",
            metadata: {
              partyId,
              messageCount: 1,
            },
            expiresAt: null,
          },
        });
      }
    });

    const notifications = await Promise.all(notificationPromises);

    // リアルタイムイベントを送信（全メンバーに）
    const messageDto = {
      id: message.id,
      type: "message" as const,
      senderId: message.senderId,
      senderName: message.sender.name,
      senderDisplayID: message.sender.displayID,
      senderAvatarUrl: message.sender.avatarUrl,
      content: message.content,
      sentAt: message.sentAt.toISOString(),
      isOwn: false,
    };

    // パーティチャットイベントを送信
    sendEventToUsers(memberIds, {
      type: "party-chat",
      data: {
        partyId,
        message: messageDto,
      },
    });

    // 通知イベントを送信
    notifications.forEach((notification) => {
      sendEventToUsers([notification.userId], {
        type: "notification",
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
          expiresAt: notification.expiresAt?.toISOString(),
        },
      });
    });

    logger.userAction("party_chat_sent", user.id, "party", {
      partyId,
      messageId: message.id,
    });

    return NextResponse.json({
      message: {
        id: message.id,
        type: "message",
        senderId: message.senderId,
        senderName: message.sender.name,
        senderDisplayID: message.sender.displayID,
        senderAvatarUrl: message.sender.avatarUrl,
        content: message.content,
        sentAt: message.sentAt.toISOString(),
        isOwn: true,
      },
    });
  } catch (error) {
    logger.error("Party chat send error", error as Error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

