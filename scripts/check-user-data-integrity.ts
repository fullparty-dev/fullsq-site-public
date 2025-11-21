/**
 * ユーザーデータの整合性チェックスクリプト
 * マイグレーション後にデータが正しく移行されているか確認
 */

import { prisma } from '../src/lib/prisma';

async function checkUserDataIntegrity() {
  console.log('=== ユーザーデータ整合性チェック ===\n');

  try {
    // 1. userDeviceフィールドの確認
    console.log('1. userDeviceフィールドの確認');
    const users = await prisma.user.findMany({
      select: {
        id: true,
        displayID: true,
        name: true,
        userDevice: true,
      },
      take: 10,
    });

    console.log(`  取得したユーザー数: ${users.length}`);
    console.log('  サンプルデータ:');
    users.forEach((user) => {
      console.log(`    - ${user.displayID} (${user.name}): userDevice = ${user.userDevice || 'NULL'}`);
    });

    // userDeviceがnullでないユーザー数
    const usersWithDevice = await prisma.user.count({
      where: {
        userDevice: {
          not: null,
        },
      },
    });
    console.log(`  userDeviceが設定されているユーザー数: ${usersWithDevice}`);

    // 2. gameProfileとgameIds/vcIdsの確認
    console.log('\n2. gameProfileとgameIds/vcIdsの確認');
    const gameProfiles = await prisma.userGameProfile.findMany({
      include: {
        gameIds: true,
        vcIds: true,
      },
      take: 5,
    });

    console.log(`  取得したgameProfile数: ${gameProfiles.length}`);
    console.log('  サンプルデータ:');
    gameProfiles.forEach((profile) => {
      console.log(`    - userId: ${profile.userId}`);
      console.log(`      gameIds数: ${profile.gameIds.length}`);
      if (profile.gameIds.length > 0) {
        profile.gameIds.forEach((gid) => {
          console.log(`        - ${gid.gameId}: ${gid.value}`);
        });
      }
      console.log(`      vcIds数: ${profile.vcIds.length}`);
      if (profile.vcIds.length > 0) {
        profile.vcIds.forEach((vid) => {
          console.log(`        - ${vid.vcToolId}: ${vid.value}`);
        });
      }
    });

    // gameIds/vcIdsを持つユーザー数
    // distinctカウントは別の方法で取得
    const uniqueGameIdUsers = await prisma.userGameId.findMany({
      select: { userId: true },
      distinct: ['userId'],
    });
    const uniqueVcIdUsers = await prisma.userVcId.findMany({
      select: { userId: true },
      distinct: ['userId'],
    });
    const usersWithGameIds = uniqueGameIdUsers.length;
    const usersWithVcIds = uniqueVcIdUsers.length;
    console.log(`  gameIdsを持つユーザー数: ${usersWithGameIds}`);
    console.log(`  vcIdsを持つユーザー数: ${usersWithVcIds}`);

    // 3. データの異常検出
    console.log('\n3. データ異常の検出');

    // userDeviceが不正な値（空文字列など）のユーザー
    const invalidUserDevices = await prisma.user.findMany({
      where: {
        userDevice: '',
      },
      select: {
        id: true,
        displayID: true,
        userDevice: true,
      },
    });
    if (invalidUserDevices.length > 0) {
      console.log(`  ⚠️  userDeviceが空文字列のユーザー: ${invalidUserDevices.length}人`);
      invalidUserDevices.forEach((user) => {
        console.log(`    - ${user.displayID}: "${user.userDevice}"`);
      });
    } else {
      console.log('  ✓ userDeviceの空文字列はありません');
    }

    // gameId/vcToolIdが小文字の可能性（大文字に統一されているべき）
    const gameIds = await prisma.userGameId.findMany({
      select: {
        gameId: true,
      },
      distinct: ['gameId'],
    });
    const lowercaseGameIds = gameIds.filter((g) => g.gameId.toLowerCase() === g.gameId && g.gameId !== g.gameId.toUpperCase());
    if (lowercaseGameIds.length > 0) {
      console.log(`  ⚠️  小文字のgameIdが見つかりました: ${lowercaseGameIds.map((g) => g.gameId).join(', ')}`);
    } else {
      console.log('  ✓ gameIdはすべて大文字または期待される形式です');
    }

    // 4. 統計情報
    console.log('\n4. 統計情報');
    const totalUsers = await prisma.user.count();
    const usersWithGameProfile = await prisma.userGameProfile.count();
    const totalGameIds = await prisma.userGameId.count();
    const totalVcIds = await prisma.userVcId.count();

    console.log(`  総ユーザー数: ${totalUsers}`);
    console.log(`  gameProfileを持つユーザー数: ${usersWithGameProfile}`);
    console.log(`  総gameIdsレコード数: ${totalGameIds}`);
    console.log(`  総vcIdsレコード数: ${totalVcIds}`);

    // 5. 最近作成されたユーザーの確認
    console.log('\n5. 最近作成されたユーザー（最新5件）');
    const recentUsers = await prisma.user.findMany({
      select: {
        id: true,
        displayID: true,
        name: true,
        userDevice: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 5,
    });
    recentUsers.forEach((user) => {
      console.log(`    - ${user.displayID} (${user.name}): ${user.userDevice || 'NULL'}, 作成日: ${user.createdAt.toISOString()}`);
    });

    console.log('\n=== チェック完了 ===');

  } catch (error) {
    console.error('エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

checkUserDataIntegrity()
  .then(() => {
    console.log('\nスクリプトが正常に完了しました');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nスクリプトがエラーで終了しました:', error);
    process.exit(1);
  });

