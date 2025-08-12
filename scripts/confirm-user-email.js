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

async function confirmUserEmail(email) {
  try {
    console.log('🔍 ユーザーを検索中...');
    console.log('メールアドレス:', email);

    // ユーザー一覧を取得
    const { data: users, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) {
      console.error('❌ ユーザー一覧取得エラー:', listError);
      return;
    }

    // 指定されたメールアドレスのユーザーを検索
    const user = users.users.find(user => user.email === email);
    if (!user) {
      console.error('❌ ユーザーが見つかりません:', email);
      return;
    }

    console.log('✅ ユーザーが見つかりました');
    console.log('ユーザーID:', user.id);
    console.log('メール確認状態:', user.email_confirmed_at ? '確認済み' : '未確認');

    if (user.email_confirmed_at) {
      console.log('✅ メールは既に確認済みです');
      return;
    }

    // メール確認を完了
    console.log('📧 メール確認を完了中...');
    const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
      email_confirm: true
    });

    if (error) {
      console.error('❌ メール確認エラー:', error);
      return;
    }

    console.log('✅ メール確認が完了しました');
    console.log('確認日時:', data.user.email_confirmed_at);
    console.log('');
    console.log('🔑 ログイン情報:');
    console.log('メールアドレス:', email);
    console.log('パスワード: 登録時に設定したパスワード');
    console.log('');
    console.log('🌐 ログインページ: http://localhost:3000/auth/login');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  }
}

// コマンドライン引数からメールアドレスを取得
const email = process.argv[2];

if (!email) {
  console.log('使用方法: node scripts/confirm-user-email.js <メールアドレス>');
  console.log('例: node scripts/confirm-user-email.js test@example.com');
  process.exit(1);
}

confirmUserEmail(email);
