const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createMatchHistory() {
  try {
    console.log('マッチ履歴作成スクリプトを開始します...');

    // 終了済みのパーティを取得
    const endedParties = await prisma.party.findMany({
      where: {
        endedAt: {
          not: null
        }
      },
      include: {
        members: true
      }
    });

    console.log(`${endedParties.length}件の終了済みパーティが見つかりました`);

    let createdCount = 0;

    for (const party of endedParties) {
      // 既にマッチ履歴が存在するかチェック
      const existingHistory = await prisma.matchHistory.findFirst({
        where: {
          partyId: party.id
        }
      });

      if (existingHistory) {
        console.log(`パーティ ${party.id} は既にマッチ履歴が存在します`);
        continue;
      }

      // 各メンバーについて、遭遇した人全員のマッチ履歴を作成
      for (const member of party.members) {
        // 自分が遭遇した人全員を抽出（退出済みも含む）
        const encounteredMembers = party.members.filter(otherMember => {
          if (otherMember.userId === member.userId) return false; // 自分は除外
          
          const memberJoinedAt = new Date(member.joinedAt);
          
          // 自分が参加した時点で既にいた人（自分より前に参加）
          if (new Date(otherMember.joinedAt) <= memberJoinedAt) {
            // 遭遇した人全員（退出済みも含む）
            return true;
          }
          
          // 自分が参加中に参加した人
          if (new Date(otherMember.joinedAt) > memberJoinedAt) {
            // 遭遇した人全員（退出済みも含む）
            return true;
          }
          
          return false;
        });

        const matchHistoryPromises = encounteredMembers.map(encounteredMember => {
          return prisma.matchHistory.create({
            data: {
              partyId: party.id,
              userId: member.userId, // 各メンバーのマッチ履歴として作成
              gameTitle: party.gameTitle,
              startAt: party.startAt,
              endedAt: party.endedAt || new Date(),
              createdAt: new Date()
            }
          });
        });

        await Promise.all(matchHistoryPromises);
      }
      createdCount++;

      console.log(`パーティ ${party.id} (${party.gameTitle}) のマッチ履歴を作成しました`);
    }

    console.log(`完了: ${createdCount}件のマッチ履歴を作成しました`);

  } catch (error) {
    console.error('エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createMatchHistory();
