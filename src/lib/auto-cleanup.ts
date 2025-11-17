import { prisma } from './prisma';

const HOURS = {
  NOW_PARTY_LIMIT: 3,
  ESTABLISHED_LIMIT: 12,
};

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

  const members = await prisma.partyMember.updateMany({
    where: {
      partyId: { in: partyIds },
      leftAt: null,
    },
    data: {
      leftAt: now,
    },
  });

  await prisma.adminLog.createMany({
    data: partyIds.map((partyId) => ({
      adminId,
      action: 'party_auto_cleanup',
      resource: 'party',
      resourceId: partyId,
      details: {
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

