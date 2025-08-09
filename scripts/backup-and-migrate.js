require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const prisma = new PrismaClient();

// Supabaseクライアント（管理者権限）
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function backupAndMigrate() {
  console.log('💾 既存データのバックアップと移行を開始...\n');

  try {
    // 1. 既存ユーザーデータをバックアップ
    console.log('📋 既存ユーザーデータを取得中...');
    const existingUsers = await prisma.user.findMany({
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true
      }
    });

    console.log(`✅ ${existingUsers.length}人のユーザーデータを取得しました`);

    // バックアップデータに displayID を追加
    const usersWithDisplayID = existingUsers.map((user, index) => ({
      ...user,
      displayID: `P${index + 1}`, // P1, P2, P3...
      // Supabase Auth情報も保存しておく
      authId: user.id
    }));

    console.log('\n📝 バックアップデータ:');
    usersWithDisplayID.forEach(user => {
      console.log(`  ${user.displayID} - ${user.name} (${user.authId})`);
    });

    // 2. Supabase Auth ユーザーリストも取得
    console.log('\n👤 Supabase Authユーザーを取得中...');
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.error('❌ Auth ユーザー取得エラー:', authError);
      return;
    }

    console.log(`✅ ${authUsers.users.length}人のAuthユーザーを確認しました`);

    // 3. データベースをリセットして新スキーマを適用
    console.log('\n🔄 データベーススキーマを更新中...');
    console.log('⚠️  この処理では既存データが一時的に削除されますが、直後に復元されます');

    // ここでユーザーに確認を求める（本来は対話的に）
    console.log('\n✅ バックアップ完了。スキーマ更新の準備ができました。');
    console.log('\n📌 次の手順:');
    console.log('1. npx prisma db push --force-reset を実行');
    console.log('2. データ復元スクリプトを実行');

    // 復元用データをファイルに保存
    const fs = require('fs');
    const backupData = {
      users: usersWithDisplayID,
      authUsers: authUsers.users,
      timestamp: new Date().toISOString()
    };

    fs.writeFileSync('backup-data.json', JSON.stringify(backupData, null, 2));
    console.log('💾 バックアップデータを backup-data.json に保存しました');

  } catch (error) {
    console.error('❌ バックアップ処理でエラーが発生:', error);
  } finally {
    await prisma.$disconnect();
  }
}

backupAndMigrate();