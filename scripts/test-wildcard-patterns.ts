#!/usr/bin/env ts-node

// パスエイリアスの問題を回避するため、直接実装
function matchPattern(pathname: string, pattern: string): boolean {
  // 完全一致
  if (pattern === pathname) {
    return true;
  }
  
  // ** パターンの処理（最も一般的なケース）
  if (pattern.endsWith('**')) {
    const prefix = pattern.slice(0, -2);
    return pathname === prefix || pathname.startsWith(prefix + '/');
  }
  
  // その他のワイルドカードパターンは正規表現で処理
  let regexPattern = pattern
    .replace(/\*\*/g, '.*')  // ** は任意の文字（/を含む）
    .replace(/\*/g, '[^/]*'); // * は/以外の任意の文字
  
  // 特殊文字をエスケープ
  regexPattern = regexPattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  
  // ** を元に戻す
  regexPattern = regexPattern.replace(/\\\\.\\\\./g, '.*');
  
  const regex = new RegExp(`^${regexPattern}$`);
  return regex.test(pathname);
}

/**
 * ワイルドカードパターンのテスト
 */

const testCases = [
  // 管理者API
  { pattern: '/api/admin/**', path: '/api/admin/users', expected: true },
  { pattern: '/api/admin/**', path: '/api/admin/users/123', expected: true },
  { pattern: '/api/admin/**', path: '/api/admin/maintenance', expected: true },
  { pattern: '/api/admin/**', path: '/api/user/profile', expected: false },
  
  // ユーザーAPI
  { pattern: '/api/user/**', path: '/api/user/profile', expected: true },
  { pattern: '/api/user/**', path: '/api/user/settings', expected: true },
  { pattern: '/api/user/**', path: '/api/user/game-profile', expected: true },
  { pattern: '/api/user/**', path: '/api/admin/users', expected: false },
  
  // パーティーAPI
  { pattern: '/api/party/**', path: '/api/party/create', expected: true },
  { pattern: '/api/party/**', path: '/api/party/123/join', expected: true },
  { pattern: '/api/party/**', path: '/api/parties', expected: false },
  
  // デバッグAPI
  { pattern: '/api/debug/**', path: '/api/debug/users', expected: true },
  { pattern: '/api/debug/**', path: '/api/debug/check-user', expected: true },
  { pattern: '/api/debug/**', path: '/api/admin/debug', expected: false },
  
  // 公開API
  { pattern: '/api/maintenance/**', path: '/api/maintenance', expected: true },
  { pattern: '/api/maintenance/**', path: '/api/maintenance/status', expected: true },
  { pattern: '/api/maintenance/**', path: '/api/user/maintenance', expected: false },
  
  // デフォルト
  { pattern: '/api/**', path: '/api/unknown', expected: true },
  { pattern: '/api/**', path: '/api/new-feature', expected: true },
  { pattern: '/api/**', path: '/api/anything/here', expected: true },
  { pattern: '/api/**', path: '/admin/users', expected: false },
];

/**
 * テスト実行
 */
function runTests() {
  console.log('🧪 ワイルドカードパターンテスト開始\n');
  
  let passed = 0;
  let failed = 0;
  
  for (const testCase of testCases) {
    const result = matchPattern(testCase.path, testCase.pattern);
    const status = result === testCase.expected ? '✅' : '❌';
    
    console.log(`${status} ${testCase.pattern} vs ${testCase.path} -> ${result} (expected: ${testCase.expected})`);
    
    if (result === testCase.expected) {
      passed++;
    } else {
      failed++;
    }
  }
  
  console.log(`\n📊 テスト結果: ${passed}個成功, ${failed}個失敗`);
  
  if (failed === 0) {
    console.log('🎉 すべてのテストが成功しました！');
  } else {
    console.log('⚠️  一部のテストが失敗しました。');
  }
}

// テスト実行
if (require.main === module) {
  runTests();
}
