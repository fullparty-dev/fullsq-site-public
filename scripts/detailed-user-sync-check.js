// ブラウザの開発者ツールで実行するスクリプト
// 実際に誰が不一致かを詳細に調査します

async function detailedUserSyncCheck() {
  console.log('🔍 詳細なユーザー同期チェックを開始します...\n');

  try {
    // 認証トークンを取得
    const token = await getAuthToken();
    if (!token) {
      console.error('❌ 認証トークンが取得できません。管理者としてログインしてください。');
      return;
    }

    console.log('✅ 認証トークンを取得しました');

    // 1. Supabase AuthとDBの比較データを取得
    console.log('\n📊 Supabase Auth vs DB 比較データを取得中...');
    const authResponse = await fetch('/api/admin/auth-users', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!authResponse.ok) {
      console.error('❌ Auth users API の取得に失敗しました:', authResponse.status);
      return;
    }

    const authData = await authResponse.json();
    console.log('✅ Auth users データを取得しました');

    // 2. DBユーザーの詳細データを取得
    console.log('\n📊 DB ユーザー詳細データを取得中...');
    const dbResponse = await fetch('/api/admin/users', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!dbResponse.ok) {
      console.error('❌ DB users API の取得に失敗しました:', dbResponse.status);
      return;
    }

    const dbData = await dbResponse.json();
    console.log('✅ DB users データを取得しました');

    // 3. 基本統計を表示
    console.log('\n📈 基本統計:');
    console.log('='.repeat(50));
    console.log(`Supabase Auth ユーザー数: ${authData.total}`);
    console.log(`DB ユーザー数: ${dbData.total}`);
    console.log(`不完全なユーザー数: ${authData.incomplete}`);
    console.log(`完全なユーザー数: ${authData.total - authData.incomplete}`);

    // 4. 不一致の詳細分析
    console.log('\n🔍 不一致の詳細分析:');
    console.log('='.repeat(50));

    // Supabase AuthのユーザーIDセット
    const authUserIds = new Set(authData.users.map(u => u.id));
    
    // DBのユーザーIDセット
    const dbUserIds = new Set(dbData.users.map(u => u.id));

    // DBにあってSupabase Authにないユーザー
    const dbOnlyUsers = dbData.users.filter(user => !authUserIds.has(user.id));
    
    // Supabase AuthにあってDBにないユーザー
    const authOnlyUsers = authData.users.filter(user => !dbUserIds.has(user.id));

    // 5. DBにあってSupabase Authにないユーザー（Supabase Authの方が少ない場合）
    if (dbOnlyUsers.length > 0) {
      console.log(`\n⚠️  DBにあってSupabase Authにないユーザー (${dbOnlyUsers.length}人):`);
      console.log('='.repeat(60));
      
      dbOnlyUsers.forEach((user, index) => {
        console.log(`\n${index + 1}. ユーザー詳細:`);
        console.log(`   ID: ${user.id}`);
        console.log(`   DisplayID: ${user.displayID}`);
        console.log(`   Name: ${user.name}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Account Status: ${user.accountStatus}`);
        console.log(`   Created: ${user.createdAt}`);
        console.log(`   Last Login: ${user.lastLoginAt || 'Never'}`);
        console.log(`   Login Count: ${user.loginCount}`);
        console.log(`   Deleted: ${user.deletedAt || 'No'}`);
        console.log(`   Hosted Parties: ${user.hostedPartyCount}`);
        console.log(`   Joined Parties: ${user.joinedPartyCount}`);
        console.log(`   Reputation: ${user.reputationScore}`);
      });

      console.log(`\n📋 この${dbOnlyUsers.length}人のユーザーがSupabase Authの方が少ない原因です。`);
      console.log('考えられる原因:');
      console.log('- 手動でDBに作成されたユーザー');
      console.log('- Supabase Authから削除されたがDBからは削除されていないユーザー');
      console.log('- テスト用に作成されたユーザー');
    }

    // 6. Supabase AuthにあってDBにないユーザー（DBの方が少ない場合）
    if (authOnlyUsers.length > 0) {
      console.log(`\n⚠️  Supabase AuthにあってDBにないユーザー (${authOnlyUsers.length}人):`);
      console.log('='.repeat(60));
      
      authOnlyUsers.forEach((user, index) => {
        console.log(`\n${index + 1}. ユーザー詳細:`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Created: ${user.createdAt}`);
        console.log(`   Email Confirmed: ${user.emailConfirmedAt || 'No'}`);
        console.log(`   Last Sign In: ${user.lastSignInAt || 'Never'}`);
        console.log(`   Is Incomplete: ${user.isIncomplete}`);
      });

      console.log(`\n📋 この${authOnlyUsers.length}人のユーザーがDBの方が少ない原因です。`);
      console.log('考えられる原因:');
      console.log('- メール認証済みだがDBにユーザー情報が作成されていない');
      console.log('- ユーザー作成処理でエラーが発生した');
    }

    // 7. 削除済みユーザーの分析
    const deletedUsers = dbData.users.filter(u => u.deletedAt);
    if (deletedUsers.length > 0) {
      console.log(`\n🗑️  削除済みユーザーの分析 (${deletedUsers.length}人):`);
      console.log('='.repeat(50));
      
      const deletedButStillInAuth = deletedUsers.filter(user => authUserIds.has(user.id));
      
      if (deletedButStillInAuth.length > 0) {
        console.log(`⚠️  削除済みだがSupabase Authに残っているユーザー (${deletedButStillInAuth.length}人):`);
        deletedButStillInAuth.forEach((user, index) => {
          console.log(`${index + 1}. ${user.displayID} (${user.name}) - 削除日: ${user.deletedAt}`);
        });
      } else {
        console.log('✅ 削除済みユーザーはSupabase Authからも適切に削除されています');
      }
    }

    // 8. 推奨アクション
    console.log(`\n🎯 推奨アクション:`);
    console.log('='.repeat(50));
    
    if (dbOnlyUsers.length > 0) {
      console.log(`1. DBにあってSupabase Authにないユーザー (${dbOnlyUsers.length}人) の対処:`);
      console.log('   - 不要なユーザー: DBから削除');
      console.log('   - 必要なユーザー: Supabase Authにユーザーを作成');
      console.log('   - テストユーザー: 本番環境では削除を推奨');
    }
    
    if (authOnlyUsers.length > 0) {
      console.log(`2. Supabase AuthにあってDBにないユーザー (${authOnlyUsers.length}人) の対処:`);
      console.log('   - 管理者画面で手動でユーザー情報を作成');
      console.log('   - または、ユーザーに再ログインを促す');
    }

    // 9. 結果の要約
    console.log(`\n📊 結果要約:`);
    console.log('='.repeat(50));
    console.log(`総ユーザー数 (Supabase Auth): ${authData.total}`);
    console.log(`総ユーザー数 (DB): ${dbData.total}`);
    console.log(`差分: ${Math.abs(authData.total - dbData.total)}`);
    
    if (authData.total > dbData.total) {
      console.log('→ DBの方が少ない（メール認証済みだがDBにユーザー情報がない）');
    } else if (authData.total < dbData.total) {
      console.log('→ Supabase Authの方が少ない（DBにあってSupabase Authにないユーザーが存在）');
    } else {
      console.log('→ 数は一致（ただし、削除済みユーザーの扱いを確認）');
    }

    return {
      authTotal: authData.total,
      dbTotal: dbData.total,
      incomplete: authData.incomplete,
      dbOnlyUsers,
      authOnlyUsers,
      deletedUsers
    };

  } catch (error) {
    console.error('❌ 調査中にエラーが発生しました:', error);
  }
}

// 実行
console.log('🚀 詳細なユーザー同期チェックを実行します...');
detailedUserSyncCheck().then(result => {
  if (result) {
    console.log('\n✅ 調査完了！上記の結果を確認してください。');
  }
});
