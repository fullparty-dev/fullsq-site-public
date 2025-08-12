const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkAndCleanDuplicateUsers() {
  try {
    console.log('🔍 重複ユーザーを確認中...');

    // 重複するdisplayIDを持つユーザーを検索
    const duplicateUsers = await prisma.$queryRaw`
      SELECT "displayID", COUNT(*) as count, array_agg(id) as user_ids
      FROM users 
      WHERE "displayID" IS NOT NULL
      GROUP BY "displayID" 
      HAVING COUNT(*) > 1
    `;

    if (duplicateUsers.length === 0) {
      console.log('✅ 重複ユーザーは見つかりませんでした');
      return;
    }

    console.log('⚠️ 重複ユーザーが見つかりました:');
    console.log(duplicateUsers);

    // 重複ユーザーを削除（最新のものを除く）
    for (const duplicate of duplicateUsers) {
      const userIds = duplicate.user_ids;
      const keepUserId = userIds[userIds.length - 1]; // 最新のユーザーを保持
      const deleteUserIds = userIds.slice(0, -1); // 古いユーザーを削除

      console.log(`🗑️ displayID "${duplicate.displayID}" の重複ユーザーを削除中...`);
      console.log(`保持するユーザーID: ${keepUserId}`);
      console.log(`削除するユーザーID: ${deleteUserIds.join(', ')}`);

      for (const userId of deleteUserIds) {
        await prisma.user.delete({
          where: { id: userId }
        });
        console.log(`✅ ユーザー ${userId} を削除しました`);
      }
    }

    console.log('✅ 重複ユーザーの削除が完了しました');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAndCleanDuplicateUsers();
