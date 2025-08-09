// displayIDバリデーションのテストスクリプト
const { validateDisplayId, generateDisplayIdSuggestions, FORBIDDEN_DISPLAY_IDS } = require('../src/lib/validation/displayId.ts');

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

// テスト実行
testValidation();
testSuggestions();
testForbiddenList();