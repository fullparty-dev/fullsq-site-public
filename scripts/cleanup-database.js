const { PrismaClient } = require('@prisma/client');

// 環境変数の読み込み
require('dotenv').config();

const prisma = new PrismaClient();

async function cleanupDatabase() {
  try {
    console.log('🧹 データベースのクリーンアップを開始します...\n');

    // tasu9exユーザーのIDを取得
    const tasu9exUser = await prisma.user.findFirst({
      where: {
        OR: [
          { displayID: 'tasu9ex' },
          { name: 'tasu9ex' }
        ]
      }
    });

    if (!tasu9exUser) {
      console.log('❌ tasu9exユーザーが見つかりません');
      return;
    }

    console.log(`✅ tasu9exユーザーを保持: ${tasu9exUser.id}`);

    // 削除対象のテーブル（履歴データ）
    const tablesToClean = [
      'parties',
      'party_members', 
      'party_chat_messages',
      'direct_messages',
      'dm_logs',
      'notifications',
      'coin_transactions',
      'user_relations',
      'report_logs',
      'user_items',
      'shop_item_users',
      'user_item_equipped'
    ];

    // 各テーブルをクリーンアップ
    for (const table of tablesToClean) {
      try {
        // tasu9exに関連するデータは保持
        let deleteCount = 0;
        
        if (table === 'parties') {
          // tasu9exがホストしたパーティ以外を削除
          deleteCount = await prisma.party.deleteMany({
            where: {
              hostId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'party_members') {
          // tasu9exが参加したパーティメンバー以外を削除
          deleteCount = await prisma.partyMember.deleteMany({
            where: {
              userId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'party_chat_messages') {
          // tasu9exが送信したメッセージ以外を削除
          deleteCount = await prisma.partyChatMessage.deleteMany({
            where: {
              senderId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'direct_messages') {
          // tasu9exに関連するメッセージ以外を削除
          deleteCount = await prisma.directMessage.deleteMany({
            where: {
              AND: [
                { senderId: { not: tasu9exUser.id } },
                { receiverId: { not: tasu9exUser.id } }
              ]
            }
          });
        } else if (table === 'dm_logs') {
          // tasu9exに関連するログ以外を削除
          deleteCount = await prisma.dMLog.deleteMany({
            where: {
              AND: [
                { userId1: { not: tasu9exUser.id } },
                { userId2: { not: tasu9exUser.id } }
              ]
            }
          });
        } else if (table === 'notifications') {
          // tasu9exの通知以外を削除
          deleteCount = await prisma.notification.deleteMany({
            where: {
              userId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'coin_transactions') {
          // tasu9exのトランザクション以外を削除
          deleteCount = await prisma.coinTransaction.deleteMany({
            where: {
              userId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'user_relations') {
          // tasu9exの関係以外を削除
          deleteCount = await prisma.userRelation.deleteMany({
            where: {
              AND: [
                { userId: { not: tasu9exUser.id } },
                { targetUserId: { not: tasu9exUser.id } }
              ]
            }
          });
        } else if (table === 'report_logs') {
          // tasu9exのレポート以外を削除
          deleteCount = await prisma.reportLog.deleteMany({
            where: {
              AND: [
                { reporterId: { not: tasu9exUser.id } },
                { targetUserId: { not: tasu9exUser.id } }
              ]
            }
          });
        } else if (table === 'user_items') {
          // tasu9exのアイテム以外を削除
          deleteCount = await prisma.userItem.deleteMany({
            where: {
              userId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'shop_item_users') {
          // tasu9exのショップアイテム以外を削除
          deleteCount = await prisma.shopItemUser.deleteMany({
            where: {
              userId: {
                not: tasu9exUser.id
              }
            }
          });
        } else if (table === 'user_item_equipped') {
          // tasu9exの装備アイテム以外を削除
          deleteCount = await prisma.userItemEquipped.deleteMany({
            where: {
              userId: {
                not: tasu9exUser.id
              }
            }
          });
        }

        console.log(`🧹 ${table}: ${deleteCount.count}件削除`);
      } catch (error) {
        console.log(`⚠️ ${table}: 削除エラー (${error.message})`);
      }
    }

    // 他のユーザーを削除（tasu9ex以外）
    const otherUsers = await prisma.user.deleteMany({
      where: {
        id: {
          not: tasu9exUser.id
        }
      }
    });

    console.log(`👥 他のユーザー: ${otherUsers.count}件削除`);

    // 最終確認
    const finalUserCount = await prisma.user.count();
    const finalPartyCount = await prisma.party.count();
    const finalNotificationCount = await prisma.notification.count();

    console.log('\n📊 クリーンアップ完了:');
    console.log(`👤 ユーザー数: ${finalUserCount}`);
    console.log(`🎮 パーティ数: ${finalPartyCount}`);
    console.log(`🔔 通知数: ${finalNotificationCount}`);

    console.log('\n✅ データベースのクリーンアップが完了しました');
    console.log('🎯 tasu9exユーザーとその関連データは保持されています');

  } catch (error) {
    console.error('❌ クリーンアップエラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
cleanupDatabase();
