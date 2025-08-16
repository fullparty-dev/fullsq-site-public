const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkPartyDetails(partyId) {
  try {
    console.log(`🔍 パーティ "${partyId}" の詳細を確認中...`);

    // パーティ情報を取得
    const party = await prisma.party.findUnique({
      where: {
        id: partyId
      },
      include: {
        host: {
          select: {
            id: true,
            displayID: true,
            name: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                displayID: true,
                name: true
              }
            }
          },
          orderBy: {
            joinedAt: 'asc'
          }
        }
      }
    });

    if (!party) {
      console.log(`❌ パーティ "${partyId}" が見つかりません`);
      return;
    }

    console.log(`✅ パーティ情報:`);
    console.log(`   ID: ${party.id}`);
    console.log(`   ゲーム: ${party.gameTitle}`);
    console.log(`   タイプ: ${party.type}`);
    console.log(`   ステータス: ${party.status}`);
    console.log(`   最大メンバー数: ${party.maxMembers}`);
    console.log(`   開始時刻: ${party.startAt}`);
    console.log(`   作成時刻: ${party.createdAt}`);
    console.log(`   メッセージ: ${party.message}`);
    console.log('');

    console.log(`👑 ホスト情報:`);
    console.log(`   ID: ${party.host.id}`);
    console.log(`   displayID: ${party.host.displayID}`);
    console.log(`   名前: ${party.host.name}`);
    console.log('');

    // アクティブなメンバー（leftAtがnull）
    const activeMembers = party.members.filter(member => member.leftAt === null);
    console.log(`📊 アクティブメンバー数: ${activeMembers.length}/${party.maxMembers}`);

    if (activeMembers.length > 0) {
      console.log('📋 アクティブメンバー:');
      activeMembers.forEach((member, index) => {
        const isHost = member.userId === party.hostId;
        console.log(`  ${index + 1}. ${member.user.name} (${member.user.displayID})`);
        console.log(`     ユーザーID: ${member.userId}`);
        console.log(`     役割: ${isHost ? 'ホスト' : 'メンバー'}`);
        console.log(`     参加日時: ${member.joinedAt}`);
        console.log('');
      });
    }

    // 退出済みメンバー
    const leftMembers = party.members.filter(member => member.leftAt !== null);
    if (leftMembers.length > 0) {
      console.log(`📊 退出済みメンバー数: ${leftMembers.length}`);
      console.log('📋 退出済みメンバー:');
      leftMembers.forEach((member, index) => {
        const isHost = member.userId === party.hostId;
        console.log(`  ${index + 1}. ${member.user.name} (${member.user.displayID})`);
        console.log(`     ユーザーID: ${member.userId}`);
        console.log(`     役割: ${isHost ? 'ホスト' : 'メンバー'}`);
        console.log(`     参加日時: ${member.joinedAt}`);
        console.log(`     退出日時: ${member.leftAt}`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// コマンドライン引数からパーティIDを取得
const partyId = process.argv[2];

if (!partyId) {
  console.log('使用方法: node scripts/check-party-details.js <パーティID>');
  console.log('例: node scripts/check-party-details.js party_123');
  process.exit(1);
}

checkPartyDetails(partyId);
