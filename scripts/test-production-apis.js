require('dotenv').config({ path: '.env.local' });

async function testProductionAPIs() {
  console.log('🧪 本番環境APIテスト開始...\n');

  const baseUrl = 'https://fullsq.gg';
  const apis = [
    '/api/users',
    '/api/test/users',
    '/api/user/displayid/check',
  ];

  for (const api of apis) {
    try {
      console.log(`📡 テスト中: ${api}`);
      const response = await fetch(`${baseUrl}${api}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log(`   Status: ${response.status}`);
      if (response.ok) {
        const data = await response.json();
        console.log(`   ✅ 成功: ${JSON.stringify(data).substring(0, 100)}...`);
      } else {
        const errorText = await response.text();
        console.log(`   ❌ エラー: ${errorText.substring(0, 200)}...`);
      }
    } catch (error) {
      console.log(`   ❌ 例外: ${error.message}`);
    }
    console.log('');
  }
}

testProductionAPIs();
