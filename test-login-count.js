require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

// Supabaseクライアントの初期化
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ 環境変数が設定されていません');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testLoginCountUpdate() {
  try {
    console.log('🔄 ログイン回数更新APIのテストを開始...');

    // テスト用のユーザーでログイン
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'tasu9ex@gmail.com',
      password: 'test123456'
    });

    if (error) {
      console.error('❌ ログインに失敗:', error.message);
      return;
    }

    console.log('✅ ログイン成功');
    console.log('ユーザーID:', data.user.id);

    // アクセストークンを取得
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.error('❌ セッションが取得できません');
      return;
    }

    console.log('🔑 アクセストークン取得成功');

    // ログイン回数更新APIを呼び出し
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ ログイン回数更新成功:', result);
    } else {
      const errorText = await response.text();
      console.error('❌ ログイン回数更新失敗:', response.status, errorText);
    }

    // ログアウト
    await supabase.auth.signOut();
    console.log('👋 ログアウト完了');

  } catch (error) {
    console.error('❌ テスト中にエラーが発生:', error);
  }
}

// テスト実行
testLoginCountUpdate();
