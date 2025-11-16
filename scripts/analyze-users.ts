import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const now = new Date();
  const days30Ago = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const days7Ago = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const days1Ago = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);

  console.log('=== User Activity Overview ===');

  // 全ユーザー数（削除済み除外）
  const totalUsers = await prisma.user.count({
    where: { deletedAt: null },
  });

  console.log(`Total users (active, not deleted): ${totalUsers}`);

  // 直近30日で登録したユーザー
  const recentUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdAt: { gte: days30Ago },
    },
    include: {
      account: true,
      gameProfile: true,
    },
  });

  console.log(`\nUsers created in last 30 days: ${recentUsers.length}`);

  const withAccount = recentUsers.filter((u) => u.account !== null);
  const withGameProfile = recentUsers.filter((u) => u.gameProfile !== null);

  console.log(`- With UserAccount: ${withAccount.length}`);
  console.log(`- With UserGameProfile: ${withGameProfile.length}`);

  // ログイン状況
  const loginStats = {
    neverLoggedIn: 0,
    loggedOnce: 0,
    loggedMultiple: 0,
    lastLoginWithin1Day: 0,
    lastLoginWithin7Days: 0,
    lastLoginWithin30Days: 0,
  };

  for (const user of recentUsers) {
    const account = user.account;
    if (!account || account.loginCount === 0) {
      loginStats.neverLoggedIn += 1;
      continue;
    }

    if (account.loginCount === 1) {
      loginStats.loggedOnce += 1;
    } else if (account.loginCount > 1) {
      loginStats.loggedMultiple += 1;
    }

    if (account.lastLoginAt) {
      const last = account.lastLoginAt;
      if (last >= days30Ago) loginStats.lastLoginWithin30Days += 1;
      if (last >= days7Ago) loginStats.lastLoginWithin7Days += 1;
      if (last >= days1Ago) loginStats.lastLoginWithin1Day += 1;
    }
  }

  console.log('\nLogin stats for users created in last 30 days:');
  console.table(loginStats);

  // パーティ関連のアクティビティ（直近30日登録ユーザーのみ）
  let hostedPartyUsers = 0;
  let joinedPartyUsers = 0;

  for (const user of recentUsers) {
    const gp = user.gameProfile;
    if (!gp) continue;

    if (gp.hostedPartyCount > 0) hostedPartyUsers += 1;
    if (gp.joinedPartyCount > 0) joinedPartyUsers += 1;
  }

  console.log('\nParty activity (users created in last 30 days):');
  console.log(`- Users who hosted at least 1 party: ${hostedPartyUsers}`);
  console.log(`- Users who joined at least 1 party: ${joinedPartyUsers}`);

  // 直近登録ユーザーの簡単なサンプル一覧
  const sampleSize = Math.min(20, recentUsers.length);
  const sortedRecent = [...recentUsers].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

  console.log(`\nSample of recent users (up to ${sampleSize}):`);
  console.table(
    sortedRecent.slice(0, sampleSize).map((u) => ({
      id: u.id,
      displayID: u.displayID,
      createdAt: u.createdAt.toISOString(),
      loginCount: u.account?.loginCount ?? 0,
      lastLoginAt: u.account?.lastLoginAt?.toISOString() ?? null,
      hostedPartyCount: u.gameProfile?.hostedPartyCount ?? 0,
      joinedPartyCount: u.gameProfile?.joinedPartyCount ?? 0,
    }))
  );
}

main()
  .catch((e) => {
    console.error('Error in analyze-users:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


