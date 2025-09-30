// アクセシビリティ・SEO問題の統一化ユーティリティ
// Phase 0.4: アクセシビリティ・SEOの緊急修正

// alt属性の標準化
export interface AltTextConfig {
  type: 'avatar' | 'banner' | 'icon' | 'screenshot' | 'logo' | 'game-icon' | 'device-icon' | 'role-icon';
  name?: string;
  context?: string;
}

export function generateAltText(config: AltTextConfig): string {
  const { type, name, context } = config;
  
  switch (type) {
    case 'avatar':
      return name ? `${name}のアバター` : 'ユーザーアバター';
    
    case 'banner':
      return name ? `${name}のバナー` : 'ユーザーバナー';
    
    case 'icon':
      return name ? `${name}アイコン` : 'アイコン';
    
    case 'screenshot':
      return name ? `${name}のスクリーンショット` : 'ゲームスクリーンショット';
    
    case 'logo':
      return name ? `${name}ロゴ` : 'アプリケーションロゴ';
    
    case 'game-icon':
      return name ? `${name}のゲームアイコン` : 'ゲームアイコン';
    
    case 'device-icon':
      return name ? `${name}デバイスアイコン` : 'デバイスアイコン';
    
    case 'role-icon':
      return name ? `${name}ロールアイコン` : 'ロールアイコン';
    
    default:
      return name || '画像';
  }
}

// aria属性の統一実装
export interface AriaConfig {
  label?: string;
  describedby?: string;
  expanded?: boolean;
  hidden?: boolean;
  live?: 'polite' | 'assertive' | 'off';
  atomic?: boolean;
}

export function generateAriaProps(config: AriaConfig): Record<string, string | boolean> {
  const props: Record<string, string | boolean> = {};
  
  if (config.label) props['aria-label'] = config.label;
  if (config.describedby) props['aria-describedby'] = config.describedby;
  if (config.expanded !== undefined) props['aria-expanded'] = config.expanded;
  if (config.hidden !== undefined) props['aria-hidden'] = config.hidden;
  if (config.live) props['aria-live'] = config.live;
  if (config.atomic !== undefined) props['aria-atomic'] = config.atomic;
  
  return props;
}

// フォーカス管理の統一化
export function generateFocusProps(id?: string): Record<string, string> {
  const props: Record<string, string> = {};
  
  if (id) {
    props.id = id;
    props['aria-describedby'] = `${id}-description`;
  }
  
  return props;
}

// キーボードナビゲーションの統一化
export interface KeyboardConfig {
  onEnter?: () => void;
  onEscape?: () => void;
  onArrowUp?: () => void;
  onArrowDown?: () => void;
  onArrowLeft?: () => void;
  onArrowRight?: () => void;
  onTab?: () => void;
  onShiftTab?: () => void;
}

export function generateKeyboardHandlers(config: KeyboardConfig) {
  return {
    onKeyDown: (event: React.KeyboardEvent) => {
      switch (event.key) {
        case 'Enter':
          config.onEnter?.();
          break;
        case 'Escape':
          config.onEscape?.();
          break;
        case 'ArrowUp':
          config.onArrowUp?.();
          break;
        case 'ArrowDown':
          config.onArrowDown?.();
          break;
        case 'ArrowLeft':
          config.onArrowLeft?.();
          break;
        case 'ArrowRight':
          config.onArrowRight?.();
          break;
        case 'Tab':
          if (event.shiftKey) {
            config.onShiftTab?.();
          } else {
            config.onTab?.();
          }
          break;
      }
    }
  };
}

// スクリーンリーダー対応の統一化
export function generateScreenReaderText(text: string, hidden: boolean = true): React.ReactNode {
  return (
    <span className={hidden ? 'sr-only' : ''}>
      {text}
    </span>
  );
}

// メタデータの重複削除用
export interface MetaConfig {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: 'website' | 'article';
}

export function generateMetaTags(config: MetaConfig) {
  return {
    title: config.title,
    description: config.description,
    keywords: config.keywords?.join(', '),
    openGraph: {
      title: config.title,
      description: config.description,
      url: config.url,
      type: config.type || 'website',
      images: config.image ? [{ url: config.image }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: config.title,
      description: config.description,
      images: config.image ? [config.image] : undefined,
    },
  };
}
