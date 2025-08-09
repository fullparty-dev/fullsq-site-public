require('dotenv').config({ path: '.env.local' });
const { request } = require('undici');

async function testUsersAPI() {
  console.log('🧪 ユーザーAPI動作テスト開始...\n');

  try {
    // 開発サーバーの起動確認
    console.log('📡 APIエンドポイントへリクエスト送信中...');
    
    const response = await request('http://localhost:3000/api/test/users', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    const data = await response.body.json();

    if (data.success) {
      console.log('✅ APIレスポンス成功!');
      console.log(`📊 取得したユーザー数: ${data.stats.totalUsers}`);
      console.log(`🎭 モックユーザー数: ${data.stats.mockUsers}`);
      console.log(`🎮 ゲームプロフィール有り: ${data.stats.withGameProfile}`);
      console.log(`⚙️ 設定データ有り: ${data.stats.withSettings}`);
      console.log(`👤 プロフィールデータ有り: ${data.stats.withProfile}\n`);

      console.log('📋 ユーザー一覧:');
      data.data.forEach((user, index) => {
        console.log(`${index + 1}. ${user.name}`);
        console.log(`   ID: ${user.id}`);
        console.log(`   アバター: ${user.avatarUrl}`);
        console.log(`   デバイス: ${user.devices.join(', ')}`);
        console.log(`   ゲーム: ${user.gameProfile?.ownedGames?.join(', ') || 'なし'}`);
        console.log(`   評価スコア: ${user.gameProfile?.reputationScore || 'N/A'}`);
        console.log(`   コイン残高: ${user.account?.coinBalance || 'N/A'}`);
        console.log('   ---');
      });

      // モックデータの整合性チェック
      console.log('\n🔍 データ整合性チェック:');
      const hasExpectedUsers = data.data.some(u => u.name.includes('たすく')) && 
                              data.data.some(u => u.name.includes('Yuki'));
      console.log(`✅ 期待するユーザーが存在: ${hasExpectedUsers ? 'YES' : 'NO'}`);
      
      const allHaveProfiles = data.data.every(u => u.gameProfile && u.settings && u.profile);
      console.log(`✅ 全ユーザーに関連データ存在: ${allHaveProfiles ? 'YES' : 'NO'}`);

    } else {
      console.error('❌ APIエラー:', data.message);
      console.error('詳細:', data.error);
    }

  } catch (error) {
    console.error('❌ テスト実行エラー:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 開発サーバーが起動していない可能性があります。');
      console.error('   次のコマンドで開発サーバーを起動してください: npm run dev');
    }
  }
}

testUsersAPI();