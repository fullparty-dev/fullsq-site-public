require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const { PrismaClient } = require('@prisma/client');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 環境変数が設定されていません');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const prisma = new PrismaClient();

async function deleteUserComplete(userId) {
  try {
    console.log(`🔍 ユーザーID "${userId}" の完全削除を開始します...\n`);

    // 1. ユーザー情報を取得
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      console.log(`❌ ユーザーID "${userId}" が見つかりませんでした`);
      return;
    }

    console.log(`✅ ユーザーが見つかりました:`);
    console.log(`- ID: ${user.id}`);
    console.log(`- displayID: ${user.displayID}`);
    console.log(`- name: ${user.name}`);
    console.log(`- created: ${user.createdAt}\n`);

    // 2. ストレージファイルを削除
    console.log('🗑️ ストレージファイルを削除中...');
    await deleteUserStorageFiles(userId, user.displayID);
    console.log('✅ ストレージファイルの削除完了\n');

    // 3. データベースからユーザーを削除（Cascadeで関連データも削除）
    console.log('🗑️ データベースからユーザーを削除中...');
    await prisma.user.delete({
      where: { id: userId }
    });
    console.log('✅ データベースからの削除完了\n');

    // 4. Supabase Authからユーザーを削除
    console.log('🗑️ Supabase Authからユーザーを削除中...');
    const { error: authDeleteError } = await supabase.auth.admin.deleteUser(userId);
    if (authDeleteError) {
      console.error('❌ Supabase Auth削除エラー:', authDeleteError);
    } else {
      console.log('✅ Supabase Authからの削除完了\n');
    }

    console.log('🎉 ユーザーの完全削除が完了しました！');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function deleteUserStorageFiles(userId, displayID) {
  try {
    // ユーザー関連のファイルパスを構築
    const userPaths = [
      `avatars/${userId}`,
      `banners/${userId}`,
      `clips/${userId}`,
      `avatars/${displayID}`,
      `banners/${displayID}`,
      `clips/${displayID}`
    ];

    // 各ストレージバケットをチェック
    const buckets = ['user-assets', 'avatars', 'banners', 'clips'];
    
    for (const bucketName of buckets) {
      try {
        // バケット内のファイルを確認
        const { data: files, error: listError } = await supabase.storage
          .from(bucketName)
          .list('', { limit: 1000 });

        if (listError) {
          console.log(`  ⚠️ ${bucketName}バケットの確認に失敗: ${listError.message}`);
          continue;
        }

        if (files && files.length > 0) {
          // ユーザー関連のファイルを特定
          const userFiles = files.filter(file => {
            const filePath = file.name.toLowerCase();
            return filePath.includes(userId.toLowerCase()) || 
                   filePath.includes(displayID.toLowerCase());
          });

          if (userFiles.length > 0) {
            console.log(`  📁 ${bucketName}バケットから${userFiles.length}個のファイルを削除中...`);
            
            // ファイルを削除
            const { error: deleteError } = await supabase.storage
              .from(bucketName)
              .remove(userFiles.map(f => f.name));

            if (deleteError) {
              console.log(`  ❌ ${bucketName}バケットのファイル削除に失敗: ${deleteError.message}`);
            } else {
              console.log(`  ✅ ${bucketName}バケットのファイル削除完了`);
            }
          }
        }
      } catch (bucketError) {
        console.log(`  ⚠️ ${bucketName}バケットの処理中にエラー: ${bucketError.message}`);
      }
    }
  } catch (error) {
    console.log(`  ⚠️ ストレージ削除処理中にエラー: ${error.message}`);
  }
}

// コマンドライン引数からユーザーIDを取得
const targetUserId = process.argv[2];

if (!targetUserId) {
  console.error('❌ ユーザーIDを指定してください');
  console.log('使用方法: node scripts/delete-user-complete.js <userId>');
  process.exit(1);
}

// 確認プロンプト
console.log('⚠️ このスクリプトはユーザーを完全に削除します');
console.log('削除されるデータ:');
console.log('  - Supabase Auth アカウント');
console.log('  - データベース内のすべての関連データ');
console.log('  - ストレージ内のユーザーファイル');
console.log('');
console.log(`対象ユーザーID: ${targetUserId}`);
console.log('');
console.log('続行しますか？ (y/N): ');

process.stdin.once('data', (data) => {
  const input = data.toString().trim().toLowerCase();
  if (input === 'y' || input === 'yes') {
    deleteUserComplete(targetUserId);
  } else {
    console.log('❌ 削除をキャンセルしました');
    process.exit(0);
  }
});
