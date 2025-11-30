import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase";

type ChatMessageDto = {
  id: string;
  type: "message" | "system";
  senderId?: string;
  senderName?: string;
  senderDisplayID?: string;
  senderAvatarUrl?: string | null;
  content: string;
  sentAt: string;
  isOwn?: boolean;
  systemEventType?: "join" | "leave" | "established";
};

export async function GET(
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
      logger.security("Invalid token used for party chat", {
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

    // パーティの存在確認とメンバー確認
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      select: {
        id: true,
        hasBeenEstablished: true,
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

    // 成立前でもチャットを利用可能（入退室ログも表示される）

    // メンバーでない場合はアクセス拒否
    if (party.members.length === 0) {
      return NextResponse.json(
        { error: "You are not a member of this party" },
        { status: 403 }
      );
    }

    // チャットメッセージを取得
    const messages = await prisma.partyChatMessage.findMany({
      where: {
        partyId,
        isRevoked: false,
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
      orderBy: {
        sentAt: "asc",
      },
    });

    // パーティの詳細情報を取得（パーティ作成時刻と成立時刻を取得するため）
    const partyDetails = await prisma.party.findUnique({
      where: { id: partyId },
      select: {
        createdAt: true,
        establishedAt: true,
        hasBeenEstablished: true,
      },
    });

    // 入退室イベントを取得（パーティ作成時点からすべての入退室を記録）
    // 一貫性のため、成立前からすべての入退室イベントを取得
    const partyCreatedAt = partyDetails?.createdAt;
    
    const allMembers = await prisma.partyMember.findMany({
      where: {
        partyId,
        // パーティ作成時点以降のすべての入退室を取得
        ...(partyCreatedAt
          ? {
              OR: [
                // 参加イベント（パーティ作成時点以降）
                {
                  joinedAt: {
                    gte: partyCreatedAt,
                  },
                },
                // 退出イベント（パーティ作成時点以降）
                {
                  leftAt: {
                    gte: partyCreatedAt,
                    not: null,
                  },
                },
              ],
            }
          : {
              // createdAtが取得できない場合はすべて取得
            }),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            displayID: true,
            avatarUrl: true,
          },
        },
        representativeMember: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                displayID: true,
              },
            },
          },
        },
      },
      orderBy: {
        joinedAt: "asc",
      },
    });

    // メッセージとシステムイベントを統合
    const chatMessages: ChatMessageDto[] = messages.map((m) => ({
      id: m.id,
      type: "message",
      senderId: m.senderId,
      senderName: m.sender.name,
      senderDisplayID: m.sender.displayID,
      senderAvatarUrl: m.sender.avatarUrl,
      content: m.content,
      sentAt: m.sentAt.toISOString(),
      isOwn: m.senderId === user.id,
    }));

    // 成立システムメッセージを追加（成立済みの場合）
    const systemEvents: ChatMessageDto[] = [];
    if (partyDetails?.hasBeenEstablished && partyDetails?.establishedAt) {
      // 成立時点はestablishedAtを使用（正確な成立時刻）
      systemEvents.push({
        id: `established-${partyId}-${partyDetails.establishedAt.getTime()}`,
        type: "system",
        senderId: '',
        senderName: 'システム',
        senderDisplayID: '',
        senderAvatarUrl: null,
        content: 'パーティが成立しました！',
        sentAt: partyDetails.establishedAt.toISOString(),
        systemEventType: "established",
      });
    }

    // 入退室イベントを追加（パーティ作成時点以降のすべて）
    for (const member of allMembers) {
      // 仲間の場合は代表者の名前を使用
      const displayName = member.isCompanion && member.representativeMember?.user
        ? `${member.representativeMember.user.name}の仲間${member.companionIndex}`
        : member.user.name;
      const displayContent = member.isCompanion && member.representativeMember?.user
        ? `${member.representativeMember.user.name}の仲間${member.companionIndex} が参加しました`
        : `${member.user.name} (@${member.user.displayID}) が参加しました`;
      const leaveContent = member.isCompanion && member.representativeMember?.user
        ? `${member.representativeMember.user.name}の仲間${member.companionIndex} が退出しました`
        : `${member.user.name} (@${member.user.displayID}) が退出しました`;

      // 参加イベント（パーティ作成時点以降に参加した場合）
      if (
        member.joinedAt &&
        partyCreatedAt &&
        member.joinedAt >= partyCreatedAt
      ) {
        systemEvents.push({
          id: `join-${member.id}-${member.joinedAt.getTime()}`,
          type: "system",
          senderId: member.userId,
          senderName: displayName,
          senderDisplayID: member.user.displayID,
          senderAvatarUrl: member.user.avatarUrl,
          content: displayContent,
          sentAt: member.joinedAt.toISOString(),
          systemEventType: "join",
        });
      }

      // 退出イベント（パーティ作成時点以降に退出した場合）
      // 成立前から参加していたメンバーも含めて、すべての退出を表示
      if (
        member.leftAt &&
        partyCreatedAt &&
        member.leftAt >= partyCreatedAt
      ) {
        systemEvents.push({
          id: `leave-${member.id}-${member.leftAt.getTime()}`,
          type: "system",
          senderId: member.userId,
          senderName: displayName,
          senderDisplayID: member.user.displayID,
          senderAvatarUrl: member.user.avatarUrl,
          content: leaveContent,
          sentAt: member.leftAt.toISOString(),
          systemEventType: "leave",
        });
      }
    }

    // すべてのメッセージとイベントを時系列でソート
    const allChatItems = [...chatMessages, ...systemEvents].sort(
      (a, b) =>
        new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
    );

    return NextResponse.json({ messages: allChatItems });
  } catch (error) {
    logger.error("Party chat fetch error", error as Error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

