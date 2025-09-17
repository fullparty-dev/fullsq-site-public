// ブラウザのコンソールで実行する修正版スクリプト
// getAuthToken関数を直接実装して使用

(async function browserSyncCheck() {
  console.log('🔍 ブラウザ同期チェックを開始...');
  
  try {
    // getAuthToken関数を直接実装
    const getAuthToken = async () => {
      // Supabaseクライアントが利用可能かチェック
      if (typeof window !== 'undefined' && window.supabase) {
        const { data: { session } } = await window.supabase.auth.getSession();
        return session?.access_token || null;
      }
      
      // フォールバック: localStorageからセッション情報を取得
      const sessionKey = Object.keys(localStorage).find(key => key.startsWith('sb-') && key.includes('auth-token'));
      if (sessionKey) {
        const sessionData = localStorage.getItem(sessionKey);
        if (sessionData) {
          try {
            const parsed = JSON.parse(sessionData);
            return parsed.access_token || null;
          } catch (e) {
            console.warn('セッションデータの解析に失敗:', e);
          }
        }
      }
      
      return null;
    };

    // 認証トークンを取得
    const token = await getAuthToken();
    if (!token) {
      console.error('❌ 認証トークンが取得できません');
      console.log('💡 解決方法:');
      console.log('1. 管理者としてログインしていることを確認');
      console.log('2. ページをリフレッシュしてから再実行');
      console.log('3. または、以下の手動方法を使用:');
      console.log('');
      console.log('// 手動でトークンを取得');
      console.log('const sessionKey = Object.keys(localStorage).find(key => key.startsWith("sb-"));');
      console.log('const sessionData = JSON.parse(localStorage.getItem(sessionKey));');
      console.log('const token = sessionData.access_token;');
      console.log('console.log("Token:", token);');
      return;
    }

    console.log('✅ 認証トークンを取得しました');

    // 両方のAPIを並行で呼び出し
    const [authResponse, dbResponse] = await Promise.all([
      fetch('/api/admin/auth-users', {
        headers: { 'Authorization': `Bearer ${token}` }
      }),
      fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
    ]);

    if (!authResponse.ok || !dbResponse.ok) {
      console.error('❌ API呼び出しに失敗しました');
      console.log('Auth API status:', authResponse.status);
      console.log('DB API status:', dbResponse.status);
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
