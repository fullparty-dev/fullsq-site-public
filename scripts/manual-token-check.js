// 手動でトークンを取得して同期チェックを実行するスクリプト
// ブラウザのコンソールで実行

(async function manualTokenSyncCheck() {
  console.log('🔍 手動トークン同期チェックを開始...');
  
  try {
    // 手動でトークンを取得
    console.log('🔑 認証トークンを手動で取得中...');
    
    const sessionKey = Object.keys(localStorage).find(key => key.startsWith('sb-') && key.includes('auth-token'));
    if (!sessionKey) {
      console.error('❌ セッションキーが見つかりません');
      console.log('💡 利用可能なlocalStorageキー:');
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('sb-')) {
          console.log(`- ${key}`);
        }
      });
      return;
    }
    
    console.log(`✅ セッションキーを発見: ${sessionKey}`);
    
    const sessionData = localStorage.getItem(sessionKey);
    if (!sessionData) {
      console.error('❌ セッションデータが取得できません');
      return;
    }
    
    let token;
    try {
      const parsed = JSON.parse(sessionData);
      token = parsed.access_token;
    } catch (e) {
      console.error('❌ セッションデータの解析に失敗:', e);
      return;
    }
    
    if (!token) {
      console.error('❌ アクセストークンが見つかりません');
      console.log('セッションデータ:', sessionData);
      return;
    }
    
    console.log('✅ 認証トークンを取得しました');
    console.log(`トークン（最初の20文字）: ${token.substring(0, 20)}...`);

    // 両方のAPIを並行で呼び出し
    console.log('\n📡 API呼び出し中...');
    const [authResponse, dbResponse] = await Promise.all([
      fetch('/api/admin/auth-users', {
        headers: { 'Authorization': `Bearer ${token}` }
      }),
      fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
    ]);

    if (!authResponse.ok) {
      console.error('❌ Auth users API呼び出しに失敗:', authResponse.status);
      const errorText = await authResponse.text();
      console.log('エラー詳細:', errorText);
      return;
    }

    if (!dbResponse.ok) {
      console.error('❌ DB users API呼び出しに失敗:', dbResponse.status);
      const errorText = await dbResponse.text();
      console.log('エラー詳細:', errorText);
      return;
    }

    const authData = await authResponse.json();
    const dbData = await dbResponse.json();

    // 基本統計
    console.log('\n📊 基本統計:');
    console.log('='.repeat(50));
    console.log(`Supabase Auth: ${authData.total}人`);
    console.log(`DB: ${dbData.total}人`);
    console.log(`不完全: ${authData.incomplete}人`);
    console.log(`差分: ${Math.abs(authData.total - dbData.total)}人`);

    // 不一致ユーザーを特定
    const authIds = new Set(authData.users.map(u => u.id));
    const dbIds = new Set(dbData.users.map(u => u.id));

    const dbOnly = dbData.users.filter(u => !authIds.has(u.id));
    const authOnly = authData.users.filter(u => !dbIds.has(u.id));

    // 結果表示
    if (dbOnly.length > 0) {
      console.log(`\n⚠️  DBにあってSupabase Authにないユーザー (${dbOnly.length}人):`);
      console.log('='.repeat(60));
      dbOnly.forEach((user, i) => {
        console.log(`${i+1}. ${user.displayID} (${user.name})`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Status: ${user.deletedAt ? '削除済み' : 'アクティブ'}`);
        console.log(`   Created: ${user.createdAt}`);
        console.log(`   Last Login: ${user.lastLoginAt || 'Never'}`);
        console.log(`   Login Count: ${user.loginCount}`);
        console.log('');
      });
    }

    if (authOnly.length > 0) {
      console.log(`\n⚠️  Supabase AuthにあってDBにないユーザー (${authOnly.length}人):`);
      console.log('='.repeat(60));
      authOnly.forEach((user, i) => {
        console.log(`${i+1}. ${user.email}`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Created: ${user.createdAt}`);
        console.log(`   Email Confirmed: ${user.emailConfirmedAt || 'No'}`);
        console.log(`   Last Sign In: ${user.lastSignInAt || 'Never'}`);
        console.log('');
      });
    }

    if (dbOnly.length === 0 && authOnly.length === 0) {
      console.log('\n✅ 同期は正常です！');
    }

    // 結果の要約
    console.log('\n📋 結果要約:');
    console.log('='.repeat(50));
    if (authData.total > dbData.total) {
      console.log('→ DBの方が少ない（メール認証済みだがDBにユーザー情報がない）');
    } else if (authData.total < dbData.total) {
      console.log('→ Supabase Authの方が少ない（DBにあってSupabase Authにないユーザーが存在）');
    } else {
      console.log('→ 数は一致（ただし、削除済みユーザーの扱いを確認）');
    }

    // 推奨アクション
    if (dbOnly.length > 0) {
      console.log('\n🎯 推奨アクション:');
      console.log('='.repeat(50));
      console.log(`DBにあってSupabase Authにないユーザー (${dbOnly.length}人) の対処:`);
      console.log('- 不要なユーザー: DBから削除');
      console.log('- 必要なユーザー: Supabase Authにユーザーを作成');
      console.log('- テストユーザー: 本番環境では削除を推奨');
    }

    // 結果を返す
    return {
      authTotal: authData.total,
      dbTotal: dbData.total,
      incomplete: authData.incomplete,
      dbOnlyUsers: dbOnly,
      authOnlyUsers: authOnly
    };

  } catch (error) {
    console.error('❌ エラー:', error);
    console.log('\n💡 トラブルシューティング:');
    console.log('1. 管理者としてログインしていることを確認');
    console.log('2. ページをリフレッシュしてから再実行');
    console.log('3. ネットワークタブでAPI呼び出しのエラーを確認');
  }
})();
