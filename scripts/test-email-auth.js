require('dotenv').config({ path: '.env.local' });

const { createClient } = require('@supabase/supabase-js');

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

async function testEmailAuth() {
  const testEmail = 'test@example.com';
  const testPassword = 'testpassword123';

  try {
    console.log('🧪 メール認証テストを開始...');
    console.log('📧 テストメールアドレス:', testEmail);
    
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

    // 新規登録テスト
    console.log('📝 新規登録テスト中...');
    
    // リダイレクトURLを設定
    const redirectUrl = process.env.NODE_ENV === 'development' 
      ? 'http://localhost:3000/auth/verify'
      : 'https://fullsq.gg/auth/verify';
    
    console.log('🔗 リダイレクトURL:', redirectUrl);
    
    const { data, error } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
      options: {
        data: {
          displayID: 'testuser',
          name: 'Test User',
        },
        emailRedirectTo: redirectUrl,
      }
    });

    if (error) {
      console.error('❌ サインアップエラー:', error);
      return;
    }

    if (data.user && !data.session) {
      console.log('✅ サインアップ成功（メール認証待ち）');
      console.log('📧 メール認証メールが送信されました');
      console.log('🔗 リダイレクトURL:', redirectUrl);
      console.log('👤 ユーザーID:', data.user.id);
      
      // メール認証の有効期限を確認
      const { data: userData, error: userError } = await supabase.auth.admin.getUserById(data.user.id);
      if (!userError && userData.user) {
        console.log('📅 ユーザー作成日時:', userData.user.created_at);
        console.log('📧 メール確認状態:', userData.user.email_confirmed_at ? '確認済み' : '未確認');
      }
      
    } else if (data.user && data.session) {
      console.log('✅ サインアップ成功（即座にログイン）');
    }

  } catch (error) {
    console.error('❌ テストエラー:', error);
  }
}

testEmailAuth().catch(console.error);
