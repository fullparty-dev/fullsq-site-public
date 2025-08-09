// API統合テストスクリプト（Next.js開発サーバーが必要）
const { request } = require('undici');

async function testApiIntegration() {
  console.log('🌐 displayID API統合テスト開始...\n');

  try {
    const baseUrl = 'http://localhost:3000';

    console.log('📡 サーバー接続テスト...');
    try {
      const healthCheck = await request(`${baseUrl}/api/users`);
      console.log('✅ サーバーに接続できました\n');
    } catch (error) {
      console.log('❌ サーバーに接続できません。npm run dev でサーバーを起動してください。');
      return;
    }

    // 1. displayID利用可能性チェックAPI
    console.log('1. 🔍 displayID利用可能性チェックAPI');
    
    const testDisplayIds = [
      { id: 'player1', expected: false, description: '既存ユーザー（使用済み）' },
      { id: 'player2', expected: false, description: '既存ユーザー（使用済み）' },
      { id: 'newuser123', expected: true, description: '新規ユーザー（利用可能）' },
      { id: 'me', expected: false, description: '予約語（禁止）' },
      { id: '.invalid', expected: false, description: '無効な形式' },
      { id: 'ab', expected: false, description: '短すぎる（2文字）' },
      { id: 'valid_user', expected: true, description: '有効な形式' },
    ];

    let passCount = 0;
    for (const testCase of testDisplayIds) {
      try {
        const response = await request(`${baseUrl}/api/user/displayid/check?id=${testCase.id}`);
        const data = await response.body.json();
        
        const passed = data.available === testCase.expected;
        if (passed) passCount++;
        
        console.log(`   ${testCase.id} (${testCase.description})`);
        console.log(`      期待: ${testCase.expected ? '利用可能' : '利用不可'}`);
        console.log(`      実際: ${data.available ? '利用可能' : '利用不可'}`);
        console.log(`      判定: ${passed ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`      理由: ${data.message}`);
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${testCase.id}): ${error.message}`);
      }
    }
    console.log(`📊 利用可能性チェック結果: ${passCount}/${testDisplayIds.length} PASS\n`);

    // 2. displayID提案API
    console.log('2. 💡 displayID提案API');
    
    const suggestionTests = [
      { name: 'tasuku', description: '一般的な名前' },
      { name: 'admin', description: '予約語' },
      { name: 'user', description: '予約語' },
      { name: 'x', description: '短すぎる名前' },
      { name: 'verylongname', description: '長い名前' },
    ];
    
    for (const testCase of suggestionTests) {
      try {
        const response = await request(`${baseUrl}/api/user/displayid/suggestions?name=${testCase.name}`);
        const data = await response.body.json();
        
        console.log(`   ${testCase.name} (${testCase.description})`);
        console.log(`      提案数: ${data.suggestions?.length || 0}`);
        data.suggestions?.forEach((suggestion, i) => {
          console.log(`      ${i + 1}. ${suggestion}`);
        });
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${testCase.name}): ${error.message}`);
      }
    }

    // 3. ユーザー一覧取得API
    console.log('3. 👥 ユーザー一覧取得API');
    
    try {
      const response = await request(`${baseUrl}/api/users`);
      const data = await response.body.json();
      
      console.log(`   ✅ 取得ユーザー数: ${data.data?.length || 0}`);
      console.log(`   📊 全体: ${data.pagination?.total || 0}人`);
      data.data?.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.name} (@${user.displayID})`);
      });
      console.log('');
    } catch (error) {
      console.log(`   ❌ API エラー: ${error.message}`);
    }

    // 4. 個別ユーザー取得API
    console.log('4. 🔎 個別ユーザー取得API (displayID指定)');
    
    const userTests = [
      { displayId: 'player1', expected: true, description: '既存ユーザー1' },
      { displayId: 'player2', expected: true, description: '既存ユーザー2' },
      { displayId: 'nonexistent', expected: false, description: '存在しないユーザー' },
      { displayId: 'PLAYER1', expected: true, description: '大文字小文字無視' },
    ];
    
    let userPassCount = 0;
    for (const testCase of userTests) {
      try {
        const response = await request(`${baseUrl}/api/users/${testCase.displayId}`);
        const data = await response.body.json();
        
        const passed = data.success === testCase.expected;
        if (passed) userPassCount++;
        
        console.log(`   ${testCase.displayId} (${testCase.description})`);
        console.log(`      期待: ${testCase.expected ? '見つかる' : '見つからない'}`);
        console.log(`      実際: ${data.success ? '見つかった' : '見つからない'}`);
        console.log(`      判定: ${passed ? '✅ PASS' : '❌ FAIL'}`);
        if (data.success) {
          console.log(`      ユーザー名: ${data.data?.name}`);
          console.log(`      実際のdisplayID: ${data.data?.displayID}`);
        }
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${testCase.displayId}): ${error.message}`);
      }
    }
    console.log(`📊 個別ユーザー取得結果: ${userPassCount}/${userTests.length} PASS\n`);

    // 5. 検索機能テスト
    console.log('5. 🔍 ユーザー検索API');
    
    const searchTests = [
      { query: 'player', description: 'displayID部分一致' },
      { query: 'たすく', description: '名前部分一致' },
      { query: 'nonexistent', description: '存在しない検索語' },
    ];
    
    for (const testCase of searchTests) {
      try {
        const response = await request(`${baseUrl}/api/users?search=${encodeURIComponent(testCase.query)}`);
        const data = await response.body.json();
        
        console.log(`   "${testCase.query}" (${testCase.description})`);
        console.log(`      検索結果: ${data.data?.length || 0}件`);
        data.data?.forEach((user, index) => {
          console.log(`      ${index + 1}. ${user.name} (@${user.displayID})`);
        });
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${testCase.query}): ${error.message}`);
      }
    }

    console.log('🎉 API統合テスト完了！');
    
    const totalTests = testDisplayIds.length + userTests.length;
    const totalPassed = passCount + userPassCount;
    console.log(`📊 総合結果: ${totalPassed}/${totalTests} PASS`);

  } catch (error) {
    console.error('❌ API統合テストでエラーが発生:', error);
  }
}

testApiIntegration();