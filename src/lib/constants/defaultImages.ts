// デフォルト画像のパス
export const DEFAULT_IMAGES = {
  // アバター画像（未設定時）
  AVATAR: '/assets/defaults/default-avatar.svg',
  
  // バナー画像（未設定時）
  BANNER: '/assets/defaults/default-banner.svg',
  
  // プロフィール画像（未設定時）
  PROFILE: '/assets/defaults/default-profile.svg',
  
  // ゲームクリップ（未設定時）
  CLIP: '/assets/defaults/default-clip.svg',
} as const;

// 画像の種類
export type ImageType = keyof typeof DEFAULT_IMAGES;

// デフォルト画像を取得する関数
export function getDefaultImage(type: ImageType): string {
  return DEFAULT_IMAGES[type];
}

// 画像URLが有効かチェックする関数
export function isValidImageUrl(url?: string | null): boolean {
  if (!url) return false;
  
  // 空文字列チェック
  if (url.trim() === '') return false;
  
  // URL形式チェック
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// 画像URLまたはデフォルト画像を取得する関数
export function getImageUrl(url?: string | null, type: ImageType = 'AVATAR'): string {
  return isValidImageUrl(url) ? url! : getDefaultImage(type);
}
