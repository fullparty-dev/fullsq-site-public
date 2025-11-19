import { prisma } from './prisma';

const HOURS = {
  NOW_PARTY_LIMIT: 3,
  ESTABLISHED_LIMIT: 12,
};

// オンデマンドクリーンアップの実行間隔（ミリ秒）
// 最後のクリーンアップから30分以上経過している場合のみ実行
const ON_DEMAND_CLEANUP_INTERVAL = 30 * 60 * 1000; // 30分

let lastCleanupTime: Date | null = null;

export type AutoCleanupReason = 'auto_cleanup_now' | 'auto_cleanup_established';

export interface AutoCleanupSummary {
  systemAdminId: string;
  nowParties: string[];
  establishedParties: string[];
  closedNow: {
    updated: number;
    members: number;
  };
  closedEstablished: {
    updated: number;
    members: number;
  };
}

export interface AutoCleanupPreview {
  systemAdminId: string;
  nowParties: Array<{
    id: string;
    gameTitle: string;
    startAt: Date;
    createdAt: Date;
    hoursAgo: number;
  }>;
  establishedParties: Array<{
    id: string;
    gameTitle: string;
    startAt: Date;
    createdAt: Date;
    hoursAgo: number;
  }>;
  threeHoursAgo: Date;
  twelveHoursAgo: Date;
}

export async function runAutoCleanup(): Promise<AutoCleanupSummary> {
  const now = new Date();
  const threeHoursAgo = new Date(now.getTime() - HOURS.NOW_PARTY_LIMIT * 60 * 60 * 1000);
  const twelveHoursAgo = new Date(now.getTime() - HOURS.ESTABLISHED_LIMIT * 60 * 60 * 1000);
  const systemAdminId = await resolveSystemAdminId();

  const [nowParties, establishedParties] = await Promise.all([
    prisma.party.findMany({
      where: {
        deletedAt: null,
        partyStatus: 'open',
        recruitmentStatus: 'available',
        terminationReason: null,
        startAt: { lte: threeHoursAgo },
      },
      select: { id: true },
    }),
    prisma.party.findMany({
      where: {
        deletedAt: null,
        partyStatus: 'open',
        terminationReason: null,
        hasBeenEstablished: true,
        createdAt: { lte: twelveHoursAgo },
      },
      select: { id: true },
    }),
  ]);

  const nowPartyIds = nowParties.map((p) => p.id);
  const establishedPartyIds = establishedParties
    .map((p) => p.id)
    .filter((id) => !nowPartyIds.includes(id));

  const closedNow = await closeParties(nowPartyIds, 'auto_cleanup_now', systemAdminId);
  const closedEstablished = await closeParties(
    establishedPartyIds,
    'auto_cleanup_established',
    systemAdminId
  );

  return {
    systemAdminId,
    nowParties: nowPartyIds,
    establishedParties: establishedPartyIds,
    closedNow,
    closedEstablished,
  };
}

async function closeParties(
  partyIds: string[],
  reason: AutoCleanupReason,
  adminId: string
) {
  if (partyIds.length === 0) {
    return { updated: 0, members: 0 };
  }

  const now = new Date();
  
  // パーティ情報とメンバー情報を取得（通知送信用・ログ記録用）
  const parties = await prisma.party.findMany({
    where: { id: { in: partyIds } },
    include: {
      host: {
        select: {
          id: true,
          displayID: true,
          name: true,
        },
      },
      members: {
        where: { leftAt: null },
        select: { userId: true },
      },
      _count: {
        select: {
          members: true,
          chatMessages: true,
          matchHistory: true,
        },
      },
    },
  });

  // パーティを閉じる
  const updated = await prisma.party.updateMany({
    where: { id: { in: partyIds } },
    data: {
      partyStatus: 'closed',
      recruitmentStatus: null,
      terminationReason: 'auto_cleanup',
      endedAt: now,
      updatedAt: now,
    },
  });

  // メンバーを退出処理
  const members = await prisma.partyMember.updateMany({
    where: {
      partyId: { in: partyIds },
      leftAt: null,
    },
    data: {
      leftAt: now,
    },
  });

  // メンバー全員に通知を送信
  const notificationPromises: Promise<unknown>[] = [];
  for (const party of parties) {
    const activeMemberIds = party.members.map((m) => m.userId);
    const reasonText = reason === 'auto_cleanup_now' 
      ? '開始時刻から3時間が経過したため自動的に閉じられました'
      : '成立から12時間が経過したため自動的に閉じられました';
    
    for (const memberId of activeMemberIds) {
      notificationPromises.push(
        prisma.notification.create({
          data: {
            userId: memberId,
            type: 'party_auto_closed',
            title: 'システムによりパーティが自動的に閉じられました',
            body: `${party.gameTitle}のパーティが${reasonText}`,
            linkUrl: '/home',
            category: 'party',
            priority: 2,
            metadata: {
              partyId: party.id,
              gameTitle: party.gameTitle,
              cleanupReason: reason,
              closedAt: now.toISOString(),
            },
          },
        })
      );
    }
  }

  // 通知を一括送信
  if (notificationPromises.length > 0) {
    await Promise.all(notificationPromises);
  }

  // 管理者ログを記録（パーティキャンセルと同じ形式）
  await prisma.adminLog.createMany({
    data: parties.map((party) => ({
      adminId,
      action: 'party_auto_cleanup',
      resource: 'party',
      resourceId: party.id,
      details: {
        partyInfo: {
          gameTitle: party.gameTitle,
          hostDisplayID: party.host.displayID,
          hostName: party.host.name,
          memberCount: party._count.members,
          chatMessageCount: party._count.chatMessages,
          matchHistoryCount: party._count.matchHistory,
          partyStatus: party.partyStatus,
          recruitmentStatus: party.recruitmentStatus,
          terminationReason: 'auto_cleanup',
          createdAt: party.createdAt,
          hasBeenEstablished: party.hasBeenEstablished,
        },
        logicalDeleteData: {
          members: party._count.members,
          chatMessages: party._count.chatMessages,
          matchHistory: party._count.matchHistory,
          terminationReason: 'auto_cleanup',
        },
        cleanupReason: reason,
        closedAt: now.toISOString(),
      },
      reason: reason === 'auto_cleanup_now' ? '自動解散 (今すぐ3h)' : '自動解散 (成立12h)',
      ipAddress: 'auto-cleanup',
      userAgent: 'auto-cleanup-script',
    })),
    skipDuplicates: true,
  });

  return { updated: updated.count, members: members.count };
}

export async function previewAutoCleanup(): Promise<AutoCleanupPreview> {
  const now = new Date();
  const threeHoursAgo = new Date(now.getTime() - HOURS.NOW_PARTY_LIMIT * 60 * 60 * 1000);
  const twelveHoursAgo = new Date(now.getTime() - HOURS.ESTABLISHED_LIMIT * 60 * 60 * 1000);
  const systemAdminId = await resolveSystemAdminId();

  const [nowParties, establishedParties] = await Promise.all([
    prisma.party.findMany({
      where: {
        deletedAt: null,
        partyStatus: 'open',
        recruitmentStatus: 'available',
        terminationReason: null,
        startAt: { lte: threeHoursAgo },
      },
      select: {
        id: true,
        gameTitle: true,
        startAt: true,
        createdAt: true,
      },
    }),
    prisma.party.findMany({
      where: {
        deletedAt: null,
        partyStatus: 'open',
        terminationReason: null,
        hasBeenEstablished: true,
        createdAt: { lte: twelveHoursAgo },
      },
      select: {
        id: true,
        gameTitle: true,
        startAt: true,
        createdAt: true,
      },
    }),
  ]);

  const nowPartyIds = nowParties.map((p) => p.id);

  return {
    systemAdminId,
    nowParties: nowParties.map((p) => ({
      id: p.id,
      gameTitle: p.gameTitle,
      startAt: p.startAt,
      createdAt: p.createdAt,
      hoursAgo: Math.round((now.getTime() - p.startAt.getTime()) / (1000 * 60 * 60) * 10) / 10,
    })),
    establishedParties: establishedParties
      .filter((p) => !nowPartyIds.includes(p.id))
      .map((p) => ({
        id: p.id,
        gameTitle: p.gameTitle,
        startAt: p.startAt,
        createdAt: p.createdAt,
        hoursAgo: Math.round((now.getTime() - p.createdAt.getTime()) / (1000 * 60 * 60) * 10) / 10,
      })),
    threeHoursAgo,
    twelveHoursAgo,
  };
}

async function resolveSystemAdminId() {
  if (process.env.SYSTEM_ADMIN_USER_ID) {
    return process.env.SYSTEM_ADMIN_USER_ID;
  }

  const displayId = process.env.SYSTEM_ADMIN_DISPLAY_ID || 'tasu9ex';
  const adminUser = await prisma.user.findFirst({
    where: {
      displayID: {
        equals: displayId,
        mode: 'insensitive',
      },
    },
    select: { id: true },
  });

  if (!adminUser) {
    throw new Error(
      `System admin user not found. Set SYSTEM_ADMIN_USER_ID or ensure displayID "${displayId}" exists.`
    );
  }

  return adminUser.id;
}

/**
 * オンデマンドクリーンアップ（パーティ一覧取得時などに呼び出し）
 * 最後のクリーンアップから一定時間経過している場合のみ実行
 * 非同期で実行されるため、レスポンス時間に影響しない
 */
export async function runOnDemandCleanup(): Promise<void> {
  const now = new Date();
  
  // 最後のクリーンアップから一定時間経過していない場合はスキップ
  if (lastCleanupTime) {
    const timeSinceLastCleanup = now.getTime() - lastCleanupTime.getTime();
    if (timeSinceLastCleanup < ON_DEMAND_CLEANUP_INTERVAL) {
      return;
    }
  }

  // 非同期でクリーンアップを実行（エラーは無視）
  runAutoCleanup()
    .then(() => {
      lastCleanupTime = new Date();
    })
    .catch(() => {
      // エラーは無視（呼び出し元には影響しない）
    });
}

