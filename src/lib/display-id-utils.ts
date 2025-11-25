/**
 * displayID関連のユーティリティ関数
 */

/**
 * displayIDから@記号を除去してクリーンなIDを取得
 * @param displayId 元のdisplayID（@記号が含まれる可能性がある）
 * @returns @記号を除去したクリーンなdisplayID
 */
export function cleanDisplayId(displayId: string): string {
  return displayId.replace(/^@+/, '');
}

/**
 * 招待コードを生成する
 * @returns 生成された招待コード（例: INVABC123）
 */
export function generateInviteCode(): string {
  return `INV${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

