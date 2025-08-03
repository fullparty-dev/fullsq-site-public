const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 環境変数が設定されていません');
  console.log('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '設定済み' : '未設定');
  console.log('SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? '設定済み' : '未設定');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createTestUser() {
  const testEmail = 'test@example.com';
  const testPassword = 'testpassword123';

  try {
    console.log('🔧 テストユーザーを作成中...');
    console.log('メールアドレス:', testEmail);
    console.log('パスワード:', testPassword);

    // 既存のユーザーを削除（存在する場合）
    const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) {
      console.error('❌ ユーザー一覧取得エラー:', listError);
      return;
    }

    const existingUser = existingUsers.users.find(user => user.email === testEmail);
    if (existingUser) {
      console.log('🗑️ 既存のテストユーザーを削除中...');
      const { error: deleteError } = await supabase.auth.admin.deleteUser(existingUser.id);
      if (deleteError) {
        console.error('❌ ユーザー削除エラー:', deleteError);
        return;
      }
      console.log('✅ 既存ユーザーを削除しました');
    }

    // 新しいユーザーを作成
    const { data, error } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true, // メール確認を自動で完了
      user_metadata: {
        name: 'Test User'
      }
    });

    if (error) {
      console.error('❌ ユーザー作成エラー:', error);
      return;
    }

    console.log('✅ テストユーザーを作成しました');
    console.log('ユーザーID:', data.user.id);
    console.log('メールアドレス:', data.user.email);
    console.log('');
    console.log('🔑 ログイン情報:');
    console.log('メールアドレス:', testEmail);
    console.log('パスワード:', testPassword);
    console.log('');
    console.log('🌐 ログインページ: http://localhost:3000/auth/login');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  }
}

createTestUser(); 