/**
 * 複数のアクティブパーティに参加しているユーザーをチェック
 * マイグレーション実行前に実行して、データの整合性を確認
 */

import { config } from 'dotenv';
import { createPrismaClient } from './create-prisma-client';

// .env.localから環境変数を読み込む
config({ path: '.env.local' });

const prisma = createPrismaClient();

async function checkDuplicateActivePartyMembers() {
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

    if (duplicateMembers.length === 0) {
      console.log('✅ 問題なし: 複数のアクティブパーティに参加しているユーザーは見つかりませんでした。');
      console.log('   マイグレーションを安全に実行できます。\n');
      return;
    }

    console.log(`⚠️  警告: ${duplicateMembers.length}人のユーザーが複数のアクティブパーティに参加しています。\n`);

    // 詳細を表示
    for (const member of duplicateMembers) {
      const user = await prisma.user.findUnique({
        where: { id: member.userId },
        select: { id: true, displayID: true, name: true }
      });

      console.log(`ユーザー: ${user?.displayID || member.userId} (${user?.name || '不明'})`);
      console.log(`  アクティブパーティ数: ${member.count}`);
      console.log(`  パーティID: ${member.partyIds.join(', ')}`);

      // パーティの詳細を取得
      const parties = await prisma.party.findMany({
        where: { id: { in: member.partyIds } },
        select: {
          id: true,
          gameTitle: true,
          partyStatus: true,
          hostId: true,
          createdAt: true
        }
      });

      parties.forEach(party => {
        const isHost = party.hostId === member.userId;
        console.log(`    - ${party.id} (${party.gameTitle}) - ${party.partyStatus} ${isHost ? '[ホスト]' : '[メンバー]'} - 作成: ${party.createdAt.toISOString()}`);
      });

      console.log('');
    }

    console.log('❌ マイグレーションを実行する前に、これらの重複を解消してください。');
    console.log('   推奨: 最新のパーティ以外のleftAtを現在時刻に設定するか、不要なパーティから退出させる。\n');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプトとして実行
if (require.main === module) {
  checkDuplicateActivePartyMembers()
    .then(() => {
      console.log('✅ チェック完了');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ チェック失敗:', error);
      process.exit(1);
    });
}

export { checkDuplicateActivePartyMembers };

