/**
 * closedパーティのメンバーでleftAtが設定されていないものを確認
 */

import { config } from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

config({ path: '.env.local' });

const prisma = createPrismaClient();

async function verifyLeftAtOnClosedParties() {
  try {
    console.log('🔍 closedパーティのメンバーでleftAtが設定されていないものを確認中...\n');

    // closedパーティのメンバーでleftAtがnullのものを検索
    const membersWithoutLeftAt = await prisma.partyMember.findMany({
      where: {
        leftAt: null,
        party: {
          partyStatus: 'closed'
        }
      },
      include: {
        user: {
          select: {
            id: true,
            displayID: true,
            name: true
          }
        },
        party: {
          select: {
            id: true,
            gameTitle: true,
            partyStatus: true,
            createdAt: true,
            endedAt: true
          }
        }
      },
      orderBy: {
        joinedAt: 'desc'
      }
    });

    if (membersWithoutLeftAt.length === 0) {
      console.log('✅ 問題なし: closedパーティのメンバーでleftAtが設定されていないものは見つかりませんでした。\n');
      return;
    }

    console.log(`⚠️  ${membersWithoutLeftAt.length}件のメンバーシップでleftAtが設定されていません。\n`);

    // ユーザーごとにグループ化
    const byUser = new Map<string, typeof membersWithoutLeftAt>();
    for (const member of membersWithoutLeftAt) {
      if (!byUser.has(member.userId)) {
        byUser.set(member.userId, []);
      }
      byUser.get(member.userId)!.push(member);
    }

    for (const [_userId, members] of byUser.entries()) {
      const user = members[0]!.user;
      console.log(`ユーザー: ${user.displayID} (${user.name})`);
      console.log(`  未設定のメンバーシップ数: ${members.length}`);
      
      for (const member of members) {
        console.log(`    - ${member.partyId} (${member.party.gameTitle}) - 参加: ${member.joinedAt.toISOString()} - パーティ終了: ${member.party.endedAt?.toISOString() || '不明'}`);
      }
      console.log('');
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  verifyLeftAtOnClosedParties()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('❌ チェック失敗:', error);
      process.exit(1);
    });
}

