import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase";

export async function GET(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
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
      logger.security("Invalid token used for DM conversation", {
        userAgent: request.headers.get("user-agent"),
      });
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    const targetUserId = params.userId;

    if (!targetUserId) {
      return NextResponse.json(
        { error: "Target userId is required" },
        { status: 400 }
      );
    }

    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: "Cannot fetch conversation with yourself" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const messages = await prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: user.id, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: user.id },
        ],
        isRevoked: false,
      },
      orderBy: {
        sentAt: "asc",
      },
    });

    const dto = messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      receiverId: m.receiverId,
      content: m.content,
      sentAt: m.sentAt.toISOString(),
      isOwn: m.senderId === user.id,
    }));

    const userId1 = user.id < targetUserId ? user.id : targetUserId;
    const userId2 = user.id < targetUserId ? targetUserId : user.id;

    await prisma.dMLog.upsert({
      where: {
        userId1_userId2: {
          userId1,
          userId2,
        },
      },
      create: {
        userId1,
        userId2,
        lastSentAt: messages[messages.length - 1]?.sentAt ?? new Date(),
        lastReadAt: new Date(),
      },
      update: {
        lastReadAt: new Date(),
      },
    });

    return NextResponse.json({ messages: dto });
  } catch (error) {
    logger.error("DM conversation error", error as Error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


