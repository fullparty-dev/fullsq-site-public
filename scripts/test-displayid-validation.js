// displayIDバリデーションのテストスクリプト
const { validateDisplayId, generateDisplayIdSuggestions, FORBIDDEN_DISPLAY_IDS } = require('../src/lib/validation/displayId.ts');
const { request } = require('undici');

function testValidation() {
  console.log('🧪 displayIDバリデーションテスト開始...\n');

  const testCases = [
    // 有効なケース
    { input: 'tasuku123', expected: true, description: '有効: 英数字' },
    { input: 'user.name', expected: true, description: '有効: ドット含む' },
    { input: 'user_name', expected: true, description: '有効: アンダースコア含む' },
    { input: 'user-name', expected: true, description: '有効: ハイフン含む' },
    { input: 'abc', expected: true, description: '有効: 最小長3文字' },
    { input: 'a'.repeat(20), expected: true, description: '有効: 最大長20文字' },

    // 無効なケース - 長さ
    { input: 'ab', expected: false, description: '無効: 2文字（短すぎ）' },
    { input: 'a'.repeat(21), expected: false, description: '無効: 21文字（長すぎ）' },
    { input: '', expected: false, description: '無効: 空文字' },

    // 無効なケース - 禁止文字列
    { input: 'me', expected: false, description: '無効: 予約語 "me"' },
    { input: 'settings', expected: false, description: '無効: 予約語 "settings"' },
    { input: 'admin', expected: false, description: '無効: 予約語 "admin"' },
    { input: 'ME', expected: false, description: '無効: 予約語 "ME"（大文字）' },

    // 無効なケース - 先頭/末尾の特殊文字
    { input: '.tasuku', expected: false, description: '無効: 先頭ドット' },
    { input: '_tasuku', expected: false, description: '無効: 先頭アンダースコア' },
    { input: 'tasuku.', expected: false, description: '無効: 末尾ドット' },
    { input: 'tasuku_', expected: false, description: '無効: 末尾アンダースコア' },

    // 無効なケース - 連続特殊文字
    { input: 'user..name', expected: false, description: '無効: 連続ドット' },
    { input: 'user__name', expected: false, description: '無効: 連続アンダースコア' },
    { input: 'user--name', expected: false, description: '無効: 連続ハイフン' },

    // 無効なケース - 数字のみ
    { input: '123', expected: false, description: '無効: 数字のみ' },
    { input: '999999', expected: false, description: '無効: 数字のみ（長い）' },

    // 無効なケース - 禁止文字
    { input: 'user@name', expected: false, description: '無効: @ 記号' },
    { input: 'user name', expected: false, description: '無効: スペース' },
    { input: 'user#name', expected: false, description: '無効: # 記号' },
  ];

  let passCount = 0;
  let totalCount = testCases.length;

  testCases.forEach((testCase, index) => {
    const result = validateDisplayId(testCase.input);
    const passed = result.isValid === testCase.expected;
    
    console.log(`${index + 1}. ${testCase.description}`);
    console.log(`   入力: "${testCase.input}"`);
    console.log(`   期待: ${testCase.expected ? '有効' : '無効'}`);
    console.log(`   結果: ${result.isValid ? '有効' : '無効'}`);
    if (!result.isValid) {
      console.log(`   エラー: ${result.error}`);
    }
    console.log(`   判定: ${passed ? '✅ PASS' : '❌ FAIL'}`);
    console.log('');

    if (passed) passCount++;
  });

  console.log(`📊 テスト結果: ${passCount}/${totalCount} PASS`);
  
  if (passCount === totalCount) {
    console.log('🎉 全てのテストが成功しました！');
  } else {
    console.log(`❌ ${totalCount - passCount} 個のテストが失敗しました。`);
  }
}

function testSuggestions() {
  console.log('\n💡 displayID提案テスト開始...\n');

  const testNames = [
    'たすく',
    'YukiYuki',
    'test user',
    'admin',  // 禁止文字列
    'x',      // 短すぎる
    'verylongusernamethatexceedslimit', // 長すぎる
  ];

  testNames.forEach((name, index) => {
    console.log(`${index + 1}. ベース名: "${name}"`);
    const suggestions = generateDisplayIdSuggestions(name);
    console.log(`   提案数: ${suggestions.length}`);
    suggestions.forEach((suggestion, i) => {
      console.log(`   ${i + 1}. ${suggestion}`);
    });
    console.log('');
  });
}

function testForbiddenList() {
  console.log('\n🚫 禁止文字列一覧:\n');
  
  console.log(`禁止文字列数: ${FORBIDDEN_DISPLAY_IDS.length}`);
  FORBIDDEN_DISPLAY_IDS.forEach((forbidden, index) => {
    console.log(`${index + 1}. "${forbidden}"`);
  });
}

async function testApiIntegration() {
  console.log('\n🌐 API統合テスト開始...\n');

  try {
    const baseUrl = 'http://localhost:3000';

    // 1. displayID利用可能性チェックAPI
    console.log('1. displayID利用可能性チェックAPI');
    
    const testDisplayIds = [
      { id: 'player1', expected: false, description: '既存ユーザー（使用済み）' },
      { id: 'player2', expected: false, description: '既存ユーザー（使用済み）' },
      { id: 'newuser123', expected: true, description: '新規ユーザー（利用可能）' },
      { id: 'me', expected: false, description: '予約語（禁止）' },
      { id: '.invalid', expected: false, description: '無効な形式' },
    ];

    for (const testCase of testDisplayIds) {
      try {
        const response = await request(`${baseUrl}/api/user/displayid/check?id=${testCase.id}`);
        const data = await response.body.json();
        
        console.log(`   ${testCase.id}: ${data.available ? '利用可能' : '利用不可'}`);
        console.log(`      期待: ${testCase.expected ? '利用可能' : '利用不可'}`);
        console.log(`      結果: ${data.available === testCase.expected ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`      理由: ${data.message}`);
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${testCase.id}): ${error.message}`);
      }
    }

    // 2. displayID提案API
    console.log('2. displayID提案API');
    
    const suggestionTests = ['tasuku', 'admin', 'user'];
    
    for (const name of suggestionTests) {
      try {
        const response = await request(`${baseUrl}/api/user/displayid/suggestions?name=${name}`);
        const data = await response.body.json();
        
        console.log(`   ベース名: "${name}"`);
        console.log(`   提案数: ${data.suggestions?.length || 0}`);
        data.suggestions?.forEach((suggestion, i) => {
          console.log(`      ${i + 1}. ${suggestion}`);
        });
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${name}): ${error.message}`);
      }
    }

    // 3. ユーザー取得API
    console.log('3. ユーザー取得API');
    
    try {
      const response = await request(`${baseUrl}/api/users`);
      const data = await response.body.json();
      
      console.log(`   取得ユーザー数: ${data.data?.length || 0}`);
      data.data?.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.name} (${user.displayID})`);
      });
      console.log('');
    } catch (error) {
      console.log(`   ❌ API エラー: ${error.message}`);
    }

    // 4. 個別ユーザー取得API
    console.log('4. 個別ユーザー取得API');
    
    const userTests = ['player1', 'player2', 'nonexistent'];
    
    for (const displayId of userTests) {
      try {
        const response = await request(`${baseUrl}/api/users/${displayId}`);
        const data = await response.body.json();
        
        console.log(`   displayID: ${displayId}`);
        console.log(`   結果: ${data.success ? '✅ 見つかりました' : '❌ 見つかりません'}`);
        if (data.success) {
          console.log(`   ユーザー名: ${data.data?.name}`);
        }
        console.log('');
      } catch (error) {
        console.log(`   ❌ API エラー (${displayId}): ${error.message}`);
      }
    }

  } catch (error) {
    console.error('❌ API統合テストでエラーが発生:', error);
  }
}

// テスト実行
async function runAllTests() {
  testValidation();
  testSuggestions();
  testForbiddenList();
  
  // Next.js開発サーバーが動いている場合のみAPI統合テストを実行
  console.log('\n⚠️ API統合テストを実行するには、Next.js開発サーバー (npm run dev) が起動している必要があります。');
  console.log('サーバーが起動している場合は、以下のコマンドを実行してください:');
  console.log('node scripts/test-api-integration.js');
}

runAllTests();