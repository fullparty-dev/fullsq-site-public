import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { supabase } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "認証が必要です" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      logger.security("Invalid token for DM inbox", {
        error: authError?.message,
        userAgent: request.headers.get("user-agent"),
      });
      const body: { error: string; details?: string } = { error: "Invalid token" };
      if (process.env.NODE_ENV === "development" && authError?.message) {
        body.details = authError.message;
      }
      return NextResponse.json(body, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "30");

    const inboxEntries = await prisma.dMLog.findMany({
      where: {
        OR: [{ userId1: user.id }, { userId2: user.id }],
      },
      orderBy: {
        lastSentAt: "desc",
      },
      take: limit,
      include: {
        user1: {
          select: {
            id: true,
            name: true,
            displayID: true,
            avatarUrl: true,
          },
        },
        user2: {
          select: {
            id: true,
            name: true,
            displayID: true,
            avatarUrl: true,
          },
        },
      },
    });

    const now = new Date();

    // DMLog は会話全体の lastSentAt / lastReadAt しか持っていないため、
    // 「最後のメッセージが自分か相手か」を directMessage から補完して、
    // 自分が送ったメッセージでは新着扱いにしないようにする
    const threads = await Promise.all(
      inboxEntries.map(async (log) => {
        const isUser1 = log.userId1 === user.id;
        const partner = isUser1 ? log.user2 : log.user1;

        const lastMessage = await prisma.directMessage.findFirst({
          where: {
            OR: [
              { senderId: user.id, receiverId: partner.id },
              { senderId: partner.id, receiverId: user.id },
            ],
            isRevoked: false,
          },
          orderBy: {
            sentAt: "desc",
          },
          select: {
            senderId: true,
            sentAt: true,
            content: true,
          },
        });

        const lastSentAt = log.lastSentAt;
        const lastReadAt = log.lastReadAt ?? null;

        // 未読件数: 相手から自分宛に送られたメッセージのうち、
        // 自分の既読時刻より後に送信されたものの数
        const unreadCount = await prisma.directMessage.count({
          where: {
            senderId: partner.id,
            receiverId: user.id,
            isRevoked: false,
            sentAt: {
              gt: lastReadAt ?? new Date(0),
            },
          },
        });

        const hasUnread = unreadCount > 0;

        return {
          threadKey: `${log.userId1}-${log.userId2}`,
          partner: {
            id: partner.id,
            name: partner.name,
            displayID: partner.displayID,
            avatarUrl: partner.avatarUrl,
          },
          lastSentAt: lastSentAt.toISOString(),
          lastReadAt: lastReadAt?.toISOString() ?? null,
          hasUnread,
          unreadCount,
          lastMessagePreview: lastMessage?.content ?? "",
        };
      })
    );

    logger.database("SELECT", "dm_logs", {
      userId: user.id,
      recordCount: threads.length,
    });
    logger.userAction("dm_inbox_listed", user.id, "dm", {
      count: threads.length,
    });

    return NextResponse.json({
      success: true,
      threads,
      fetchedAt: now.toISOString(),
    });
  } catch (_error) {
    logger.error("Failed to fetch DM inbox", _error as Error);

    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}


