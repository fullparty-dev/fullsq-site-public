const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanupBlobUrls() {
  try {
    console.log('🧹 Blob URLのクリーンアップを開始...');

    // blob URLを持つユーザーを検索
    const usersWithBlobUrls = await prisma.user.findMany({
      where: {
        OR: [
          { avatarUrl: { startsWith: 'blob:' } },
          { bannerUrl: { startsWith: 'blob:' } },
          { clipUrl: { startsWith: 'blob:' } }
        ]
      },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bannerUrl: true,
        clipUrl: true
      }
    });

    console.log(`📊 ${usersWithBlobUrls.length}人のユーザーにblob URLが見つかりました`);

    for (const user of usersWithBlobUrls) {
      console.log(`\n👤 ユーザー: ${user.name} (${user.id})`);
      
      const updateData = {};
      
      if (user.avatarUrl?.startsWith('blob:')) {
        console.log(`  ❌ Avatar blob URL: ${user.avatarUrl}`);
        updateData.avatarUrl = null;
      }
      
      if (user.bannerUrl?.startsWith('blob:')) {
        console.log(`  ❌ Banner blob URL: ${user.bannerUrl}`);
        updateData.bannerUrl = null;
      }
      
      if (user.clipUrl?.startsWith('blob:')) {
        console.log(`  ❌ Clip blob URL: ${user.clipUrl}`);
        updateData.clipUrl = null;
      }

      // blob URLをnullに更新
      await prisma.user.update({
        where: { id: user.id },
        data: updateData
      });

      console.log(`  ✅ blob URLを削除しました`);
    }

    console.log('\n🎉 Blob URLのクリーンアップが完了しました！');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanupBlobUrls();
