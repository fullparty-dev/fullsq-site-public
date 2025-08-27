import crypto from 'crypto';

/**
 * CSRFトークンを生成
 */
export function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * CSRFトークンを検証
 */
export function verifyCSRFToken(token: string, storedToken: string): boolean {
  return token === storedToken;
}
