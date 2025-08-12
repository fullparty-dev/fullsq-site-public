/**
 * displayIDのバリデーション関数
 */

// 禁止文字列（予約語）
const FORBIDDEN_DISPLAY_IDS = [
  'me',
  'settings', 
  'admin',
  'api',
  'www',
  'app',
  'mail',
  'support',
  'help',
  'about',
  'privacy',
  'terms',
  'login',
  'logout',
  'signup',
  'register',
  'profile',
  'user',
  'users',
  'account',
  'accounts',
  'home',
  'dashboard',
  'config',
  'system',
  'root',
  'null',
  'undefined'
];

// displayIDのバリデーション結果の型
export interface DisplayIdValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * displayIDの形式をバリデーションする
 * @param displayId バリデーションするdisplayID
 * @returns バリデーション結果
 */
export function validateDisplayId(displayId: string): DisplayIdValidationResult {
  // 1. 必須チェック
  if (!displayId || displayId.trim() === '') {
    return {
      isValid: false,
      error: 'displayIDは必須です'
    };
  }

  const trimmedId = displayId.trim();

  // 2. 長さチェック (3-20文字)
  if (trimmedId.length < 3 || trimmedId.length > 20) {
    return {
      isValid: false,
      error: 'displayIDは3文字以上20文字以下で入力してください'
    };
  }

  // 3. 禁止文字列チェック（大文字小文字を区別しない）
  if (FORBIDDEN_DISPLAY_IDS.some(forbidden => 
    forbidden.toLowerCase() === trimmedId.toLowerCase()
  )) {
    return {
      isValid: false,
      error: `"${trimmedId}" は予約語のため使用できません`
    };
  }

  // 4. 先頭/末尾のドット・アンダースコアチェック
  if (trimmedId.startsWith('.') || trimmedId.startsWith('_')) {
    return {
      isValid: false,
      error: 'displayIDの先頭にドット(.)やアンダースコア(_)は使用できません'
    };
  }

  if (trimmedId.endsWith('.') || trimmedId.endsWith('_')) {
    return {
      isValid: false,
      error: 'displayIDの末尾にドット(.)やアンダースコア(_)は使用できません'
    };
  }

  // 5. 使用可能文字チェック（英数字、ドット、アンダースコア、ハイフンのみ）
  const allowedPattern = /^[a-zA-Z0-9._-]+$/;
  console.log(`🔍 バリデーション詳細:`, {
    displayId: trimmedId,
    pattern: allowedPattern.toString(),
    testResult: allowedPattern.test(trimmedId),
    length: trimmedId.length,
    characters: trimmedId.split('').map(c => ({ char: c, code: c.charCodeAt(0) }))
  });
  
  if (!allowedPattern.test(trimmedId)) {
    return {
      isValid: false,
      error: 'displayIDには英数字、ドット(.)、アンダースコア(_)、ハイフン(-)のみ使用できます'
    };
  }

  // 6. 連続する特殊文字のチェック（例：.. __ -- は禁止）
  const consecutiveSpecialChars = /[._-]{2,}/;
  if (consecutiveSpecialChars.test(trimmedId)) {
    return {
      isValid: false,
      error: 'ドット、アンダースコア、ハイフンを連続して使用することはできません'
    };
  }

  // 7. 数字のみのチェック（例：123 は禁止）
  const numbersOnly = /^\d+$/;
  if (numbersOnly.test(trimmedId)) {
    return {
      isValid: false,
      error: 'displayIDは数字のみにすることはできません'
    };
  }

  // 8. 先頭は英字で始まることを推奨（必須ではない）
  if (!/^[a-zA-Z]/.test(trimmedId)) {
    // 警告のみ、エラーにはしない
    console.warn(`displayID "${trimmedId}" は英字で始まることを推奨します`);
  }

  return {
    isValid: true
  };
}

/**
 * displayIDを正規化する（前後の空白削除など）
 * @param displayId 正規化するdisplayID
 * @returns 正規化されたdisplayID
 */
export function normalizeDisplayId(displayId: string): string {
  return displayId.trim().toLowerCase();
}

/**
 * displayIDの提案を生成する
 * @param baseName ベースとなる名前
 * @returns 提案されるdisplayIDのリスト
 */
export function generateDisplayIdSuggestions(baseName: string): string[] {
  const normalized = baseName.toLowerCase().replace(/[^a-zA-Z0-9]/g, '');
  const suggestions: string[] = [];

  if (normalized.length >= 3) {
    // ベース名をそのまま
    suggestions.push(normalized);
    
    // 数字を追加したバリエーション
    for (let i = 1; i <= 3; i++) {
      suggestions.push(`${normalized}${i}`);
    }
    
    // ランダムな数字を追加
    const randomNum = Math.floor(Math.random() * 999) + 1;
    suggestions.push(`${normalized}${randomNum}`);
    
    // 短縮版
    if (normalized.length > 6) {
      const shortened = normalized.substring(0, 6);
      suggestions.push(shortened);
      suggestions.push(`${shortened}${Math.floor(Math.random() * 99) + 1}`);
    }
  }

  // 禁止文字列とバリデーションをチェック
  return suggestions.filter(suggestion => {
    const validation = validateDisplayId(suggestion);
    return validation.isValid;
  }).slice(0, 5); // 最大5つまで
}

export { FORBIDDEN_DISPLAY_IDS };