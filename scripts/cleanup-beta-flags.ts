import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('=== Cleanup beta_tester flags ===');

  // 対象ユーザー: specialFlags に beta_tester を含むユーザーアカウント
  const accounts = await prisma.userAccount.findMany({
    where: {
      specialFlags: {
        has: 'beta_tester',
      },
    },
    select: {
      userId: true,
      specialFlags: true,
    },
  });

  console.log(`Found ${accounts.length} users with beta_tester flag`);

  let kept = 0;
  let removed = 0;

  for (const account of accounts) {
    // このユーザーの招待コードで参加したユーザー数をカウント
    const user = await prisma.user.findUnique({
      where: { id: account.userId },
      select: { inviteCode: true },
    });

    if (!user?.inviteCode) continue;

    const referralCount = await prisma.user.count({
      where: {
        usedInviteCode: user.inviteCode,
        deletedAt: null,
      },
    });

    if (referralCount >= 2) {
      kept += 1;
      continue;
    }

    // 2人未満なら beta_tester フラグを外す
    const nextFlags = (account.specialFlags || []).filter((f) => f !== 'beta_tester');

    await prisma.userAccount.update({
      where: { userId: account.userId },
      data: {
        specialFlags: nextFlags,
      },
    });

    removed += 1;
  }

  console.log(`Kept beta_tester for ${kept} users (2+ referrals)`);
  console.log(`Removed beta_tester for ${removed} users (<2 referrals)`);
}

main()
  .catch((e) => {
    console.error('Error in cleanup-beta-flags:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


