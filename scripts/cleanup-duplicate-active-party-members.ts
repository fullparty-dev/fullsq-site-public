/**
 * 複数のアクティブパーティに参加しているユーザーの重複を解消
 * closedパーティのメンバーのleftAtを設定する
 */

import { config } from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

// .env.localから環境変数を読み込む
config({ path: '.env.local' });

const prisma = createPrismaClient();

async function cleanupDuplicateActivePartyMembers() {
  try {
    console.log('🔍 複数のアクティブパーティに参加しているユーザーをチェック中...\n');

    // leftAt IS NULLのレコードをグループ化して、userIdごとにカウント
    const duplicateMembers = await prisma.$queryRaw<Array<{
      userId: string;
      count: bigint;
      partyIds: string[];
    }>>`
      SELECT 
        "userId",
        COUNT(*)::int as count,
        array_agg("partyId") as "partyIds"
      FROM "party_members"
      WHERE "leftAt" IS NULL
      GROUP BY "userId"
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC;
    `;

    // closedパーティのメンバーでleftAtが設定されていないものも修正
    const closedMembersWithoutLeftAt = await prisma.partyMember.findMany({
      where: {
        leftAt: null,
        party: {
          partyStatus: 'closed'
        }
      },
      include: {
        party: {
          select: {
            id: true,
            partyStatus: true,
            createdAt: true,
            endedAt: true
          }
        }
      }
    });

    let totalFixed = 0;

    // closedパーティのメンバーシップを先に修正
    if (closedMembersWithoutLeftAt.length > 0) {
      console.log(`📋 closedパーティのメンバーでleftAtが設定されていないもの: ${closedMembersWithoutLeftAt.length}件\n`);
      for (const membership of closedMembersWithoutLeftAt) {
        await prisma.partyMember.update({
          where: { id: membership.id },
          data: { leftAt: membership.party.endedAt || membership.party.createdAt }
        });
        console.log(`  ✅ ${membership.partyId} (closed) から退出させました`);
        totalFixed++;
      }
      console.log('');
    }

    if (duplicateMembers.length === 0) {
      if (totalFixed === 0) {
        console.log('✅ 問題なし: 複数のアクティブパーティに参加しているユーザーは見つかりませんでした。\n');
      }
      console.log(`✅ クリーンアップ完了: ${totalFixed}件のメンバーシップを修正しました。\n`);
      return;
    }

    console.log(`⚠️  ${duplicateMembers.length}人のユーザーが複数のアクティブパーティに参加しています。\n`);

    for (const member of duplicateMembers) {
      // 各ユーザーのアクティブパーティを取得
      const activeMemberships = await prisma.partyMember.findMany({
        where: {
          userId: member.userId,
          leftAt: null
        },
        include: {
          party: {
            select: {
              id: true,
              partyStatus: true,
              createdAt: true
            }
          }
        },
        orderBy: {
          joinedAt: 'desc' // 最新の参加順
        }
      });

      // closedパーティのメンバーシップを特定
      const closedMemberships = activeMemberships.filter(m => m.party.partyStatus === 'closed');
      
      if (closedMemberships.length === 0) {
        // closedパーティがない場合は、最新の1つ以外を退出させる
        const toExit = activeMemberships.slice(1); // 最新以外
        
        for (const membership of toExit) {
          await prisma.partyMember.update({
            where: { id: membership.id },
            data: { leftAt: new Date() }
          });
          console.log(`  ✅ ${membership.partyId} から退出させました（最新以外）`);
          totalFixed++;
        }
      } else {
        // closedパーティのメンバーシップのleftAtを設定
        for (const membership of closedMemberships) {
          await prisma.partyMember.update({
            where: { id: membership.id },
            data: { leftAt: membership.party.createdAt } // パーティが閉じられた時刻として、パーティの作成時刻を使用
          });
          console.log(`  ✅ ${membership.partyId} (closed) から退出させました`);
          totalFixed++;
        }
      }
    }

    console.log(`\n✅ クリーンアップ完了: ${totalFixed}件のメンバーシップを修正しました。\n`);

    // 再度チェック
    const remainingDuplicates = await prisma.$queryRaw<Array<{
      userId: string;
      count: bigint;
    }>>`
      SELECT 
        "userId",
        COUNT(*)::int as count
      FROM "party_members"
      WHERE "leftAt" IS NULL
      GROUP BY "userId"
      HAVING COUNT(*) > 1;
    `;

    if (remainingDuplicates.length === 0) {
      console.log('✅ すべての重複が解消されました。マイグレーションを安全に実行できます。\n');
    } else {
      console.log(`⚠️  まだ ${remainingDuplicates.length}人のユーザーに重複が残っています。\n`);
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプトとして実行
if (require.main === module) {
  cleanupDuplicateActivePartyMembers()
    .then(() => {
      console.log('✅ クリーンアップ完了');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ クリーンアップ失敗:', error);
      process.exit(1);
    });
}

export { cleanupDuplicateActivePartyMembers };

