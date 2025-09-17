// 既存のAPIエンドポイントを使ってユーザー同期状況を調査するスクリプト
// このスクリプトは環境変数なしで実行できます

async function checkUserSyncViaAPI() {
  console.log('🔍 API経由でユーザー同期状況を調査します...\n')

  try {
    // 管理者権限が必要なAPIエンドポイント
    const authUsersUrl = '/api/admin/auth-users'
    const dbUsersUrl = '/api/admin/users'
    
    console.log('📋 調査対象のAPIエンドポイント:')
    console.log(`- ${authUsersUrl} (Supabase Auth + DB比較)`)
    console.log(`- ${dbUsersUrl} (DBユーザー一覧)`)
    
    console.log('\n⚠️  注意: このスクリプトを実行するには:')
    console.log('1. 管理者権限のトークンが必要です')
    console.log('2. ブラウザの開発者ツールで以下のAPIを直接呼び出してください:')
    console.log('')
    console.log('// 1. Supabase AuthとDBの比較')
    console.log('fetch("/api/admin/auth-users", {')
    console.log('  headers: { "Authorization": "Bearer YOUR_ADMIN_TOKEN" }')
    console.log('})')
    console.log('.then(r => r.json())')
    console.log('.then(data => {')
    console.log('  console.log("Supabase Auth vs DB 比較:", data);')
    console.log('  console.log("不完全なユーザー数:", data.incomplete);')
    console.log('  console.log("完全なユーザー数:", data.total - data.incomplete);')
    console.log('});')
    console.log('')
    console.log('// 2. DBユーザーの詳細')
    console.log('fetch("/api/admin/users", {')
    console.log('  headers: { "Authorization": "Bearer YOUR_ADMIN_TOKEN" }')
    console.log('})')
    console.log('.then(r => r.json())')
    console.log('.then(data => {')
    console.log('  console.log("DBユーザー詳細:", data);')
    console.log('});')
    
    console.log('\n📊 期待される結果の分析:')
    console.log('='.repeat(50))
    console.log('1. Supabase Authの方が少ない場合:')
    console.log('   - DBにあってSupabase Authにないユーザーが存在')
    console.log('   - 原因: 手動でDBに作成されたユーザー、またはSupabase Authから削除されたユーザー')
    console.log('')
    console.log('2. DBの方が少ない場合:')
    console.log('   - Supabase AuthにあってDBにないユーザーが存在')
    console.log('   - 原因: メール認証済みだがDBにユーザー情報が作成されていない')
    console.log('')
    console.log('3. 数が一致する場合:')
    console.log('   - 同期は正常')
    console.log('   - ただし、削除済みユーザーの扱いを確認する必要がある')
    
    console.log('\n🔍 具体的な調査手順:')
    console.log('='.repeat(50))
    console.log('1. ブラウザで管理者ページにログイン')
    console.log('2. 開発者ツールのコンソールを開く')
    console.log('3. 上記のJavaScriptコードを実行')
    console.log('4. 結果を分析して具体的な差分を確認')
    
    console.log('\n📋 分析すべきポイント:')
    console.log('='.repeat(50))
    console.log('- 不完全なユーザーのメールアドレス')
    console.log('- 不完全なユーザーの作成日時')
    console.log('- 不完全なユーザーのメール認証状況')
    console.log('- 削除済みユーザーの存在')
    console.log('- 手動作成されたユーザーの存在')

  } catch (error) {
    console.error('❌ 調査中にエラーが発生しました:', error)
  }
}

// スクリプト実行
checkUserSyncViaAPI()
  .then(() => {
    console.log('\n🏁 調査手順の説明完了')
    console.log('実際の調査は上記の手順に従ってブラウザで実行してください。')
  })
  .catch((error) => {
    console.error('❌ スクリプト実行エラー:', error)
  })
