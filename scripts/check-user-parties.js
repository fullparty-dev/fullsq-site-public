const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserParties(userId) {
  try {
    console.log(`🔍 ユーザー ${userId} の参加中パーティを確認中...`);

    // ユーザーの参加中パーティを取得
    const activeParties = await prisma.partyMember.findMany({
      where: {
        userId: userId,
        leftAt: null
      },
      include: {
        party: {
          select: {
            id: true,
            gameTitle: true,
            hostId: true,
            status: true,
            createdAt: true
          }
        }
      }
    });

    console.log(`📊 参加中パーティ数: ${activeParties.length}`);

    if (activeParties.length > 0) {
      console.log('📋 参加中パーティ詳細:');
      activeParties.forEach((member, index) => {
        const isHost = member.party.hostId === userId;
        console.log(`  ${index + 1}. パーティID: ${member.party.id}`);
        console.log(`     ゲーム: ${member.party.gameTitle}`);
        console.log(`     ステータス: ${member.party.status}`);
        console.log(`     ホストID: ${member.party.hostId}`);
        console.log(`     あなたの役割: ${isHost ? 'ホスト' : 'メンバー'}`);
        console.log(`     参加日時: ${member.joinedAt}`);
        console.log('');
      });
    } else {
      console.log('✅ 参加中のパーティはありません');
    }

    // 過去に参加したパーティも確認
    const allParties = await prisma.partyMember.findMany({
      where: {
        userId: userId
      },
      include: {
        party: {
          select: {
            id: true,
            gameTitle: true,
            hostId: true,
            status: true
          }
        }
      },
      orderBy: {
        joinedAt: 'desc'
      }
    });

    console.log(`📊 全参加履歴: ${allParties.length}件`);
    
    if (allParties.length > 0) {
      console.log('📋 全参加履歴:');
      allParties.forEach((member, index) => {
        const isHost = member.party.hostId === userId;
        const status = member.leftAt ? '退出済み' : '参加中';
        console.log(`  ${index + 1}. パーティID: ${member.party.id}`);
        console.log(`     ゲーム: ${member.party.gameTitle}`);
        console.log(`     パーティステータス: ${member.party.status}`);
        console.log(`     あなたの役割: ${isHost ? 'ホスト' : 'メンバー'}`);
        console.log(`     参加状況: ${status}`);
        console.log(`     参加日時: ${member.joinedAt}`);
        if (member.leftAt) {
          console.log(`     退出日時: ${member.leftAt}`);
        }
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// コマンドライン引数からユーザーIDを取得
const userId = process.argv[2];

if (!userId) {
  console.log('使用方法: node scripts/check-user-parties.js <ユーザーID>');
  console.log('例: node scripts/check-user-parties.js user_123');
  process.exit(1);
}

checkUserParties(userId);
