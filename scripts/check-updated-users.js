require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUpdatedUsers() {
  console.log('👥 更新されたユーザー情報を確認中...\n');

  try {
    // モックユーザーを取得
    const users = await prisma.user.findMany({
      include: {
        account: true
      },
      where: {
        account: {
          specialFlags: {
            has: 'mock_user'
          }
        }
      }
    });

    console.log(`📋 モックユーザー数: ${users.length}人\n`);

    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   🖼️ アバター: ${user.avatarUrl}`);
      console.log(`   🎨 バナー: ${user.bannerUrl}`);
      console.log(`   🎬 クリップ: ${user.clipUrl}`);
      console.log(`   📅 更新日時: ${user.updatedAt.toISOString()}`);
      
      // Storage URLかどうかをチェック
      const isStorageAvatar = user.avatarUrl?.includes('.supabase.co/storage/');
      const isStorageBanner = user.bannerUrl?.includes('.supabase.co/storage/');
      const isStorageClip = user.clipUrl?.includes('.supabase.co/storage/');
      
      console.log(`   ✅ Storage URL使用状況:`);
      console.log(`      アバター: ${isStorageAvatar ? '✓' : '✗'}`);
      console.log(`      バナー: ${isStorageBanner ? '✓' : '✗'}`);
      console.log(`      クリップ: ${isStorageClip ? '✓' : '✗'}`);
      console.log('   ---\n');
    });

    // サマリー
    const storageUsageCount = users.reduce((acc, user) => {
      if (user.avatarUrl?.includes('.supabase.co/storage/')) acc.avatar++;
      if (user.bannerUrl?.includes('.supabase.co/storage/')) acc.banner++;
      if (user.clipUrl?.includes('.supabase.co/storage/')) acc.clip++;
      return acc;
    }, { avatar: 0, banner: 0, clip: 0 });

    console.log('📊 Storage URL使用統計:');
    console.log(`   アバター: ${storageUsageCount.avatar}/${users.length}`);
    console.log(`   バナー: ${storageUsageCount.banner}/${users.length}`);
    console.log(`   クリップ: ${storageUsageCount.clip}/${users.length}`);

    const allUsingStorage = users.every(user => 
      user.avatarUrl?.includes('.supabase.co/storage/') &&
      user.bannerUrl?.includes('.supabase.co/storage/') &&
      user.clipUrl?.includes('.supabase.co/storage/')
    );

    console.log(`\n🎉 全ユーザーがStorage URL使用: ${allUsingStorage ? '✓' : '✗'}`);

  } catch (error) {
    console.error('❌ ユーザー確認エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUpdatedUsers();