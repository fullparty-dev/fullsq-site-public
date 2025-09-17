// 管理者画面で簡単に実行できるスクリプト
// ブラウザの開発者ツールのコンソールに貼り付けて実行

(async function quickSyncCheck() {
  console.log('🔍 クイック同期チェックを開始...');
  
  try {
    // 認証トークンを取得
    const token = await getAuthToken();
    if (!token) {
      console.error('❌ 認証トークンが取得できません');
      return;
    }

    // 両方のAPIを並行で呼び出し
    const [authResponse, dbResponse] = await Promise.all([
      fetch('/api/admin/auth-users', {
        headers: { 'Authorization': `Bearer ${token}` }
      }),
      fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
    ]);

    const authData = await authResponse.json();
    const dbData = await dbResponse.json();

    // 基本統計
    console.log('\n📊 基本統計:');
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
      dbOnly.forEach((user, i) => {
        console.log(`${i+1}. ${user.displayID} (${user.name}) - ${user.deletedAt ? '削除済み' : 'アクティブ'}`);
      });
    }

    if (authOnly.length > 0) {
      console.log(`\n⚠️  Supabase AuthにあってDBにないユーザー (${authOnly.length}人):`);
      authOnly.forEach((user, i) => {
        console.log(`${i+1}. ${user.email} - ${user.emailConfirmedAt ? '認証済み' : '未認証'}`);
      });
    }

    if (dbOnly.length === 0 && authOnly.length === 0) {
      console.log('\n✅ 同期は正常です！');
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
  }
})();
