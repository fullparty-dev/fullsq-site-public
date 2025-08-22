/**
 * アプリケーション全体の色設定
 * シックなダークテーマをベースにしたSNS系アプリの色設定
 */

export const COLORS = {
  // メインカラー（ブランドカラー）
  primary: {
    main: '#1a1a1a',        // メイン背景色（ダークグレー）
    light: '#2a2a2a',       // ライト背景色
    dark: '#0f0f0f',        // ダーク背景色
    contrast: '#ffffff',    // コントラスト色（白文字）
  },

  // セカンダリカラー（アクセント）
  secondary: {
    main: '#007AFF',        // iOSブルー（アクセント）
    light: '#4DA3FF',       // ライトブルー
    dark: '#0056CC',        // ダークブルー
    contrast: '#ffffff',    // コントラスト色
  },

  // 背景色
  background: {
    main: '#0a0a0a',        // メイン背景（ほぼ黒）
    card: '#1a1a1a',        // カード背景
    cardInner: '#0f0f0f',   // 内部カード背景（より暗い）
    cardHighlight: '#242424', // カードハイライト背景（より明るい）
    muted: '#242424',       // ミュート背景（より明るい）
    modal: '#2a2a2a',       // モーダル背景
    overlay: 'rgba(0, 0, 0, 0.8)', // オーバーレイ
  },

  // テキスト色
  text: {
    primary: '#ffffff',     // メインテキスト（白）
    secondary: '#b3b3b3',   // セカンダリテキスト（グレー）
    muted: '#808080',       // ミュートテキスト（ダークグレー）
    disabled: '#404040',    // 無効テキスト
  },

  // ボーダー色
  border: {
    main: '#333333',        // メインボーダー
    light: '#404040',       // ライトボーダー
    dark: '#1a1a1a',        // ダークボーダー
  },

  // 状態色
  status: {
    success: '#34C759',     // 成功（グリーン）
    warning: '#FF9500',     // 警告（オレンジ）
    error: '#FF3B30',       // エラー（レッド）
    info: '#007AFF',        // 情報（ブルー）
  },

  // ゲーム関連色
  game: {
    apex: '#FF6B35',        // Apex Legends オレンジ
    valorant: '#FF4655',    // Valorant レッド
    overwatch: '#FF9C00',   // Overwatch オレンジ
    csgo: '#FFD700',        // CS:GO ゴールド
  },

  // ランク色
  ranks: {
    // Apex Legends
    rookie: '#8B4513',
    bronze: '#CD7F32',
    silver: '#C0C0C0',
    gold: '#FFD700',
    platinum: '#40E0D0',
    diamond: '#0066CC',
    master: '#8A2BE2',
    predator: '#DC143C',
    
    // Valorant
    iron: '#4A4A4A',
    ascendant: '#00FF7F',
    immortal: '#FF69B4',
    radiant: '#FFFF00',
    
    // Overwatch 2
    grandmaster: '#FF4500',
    top500: '#DC143C',
    
    // Rainbow Six Siege
    copper: '#B87333',
    emerald: '#50C878',
    champion: '#DC143C',
  },

  // 評価色
  rating: {
    positive: '#34C759',    // ポジティブ評価
    negative: '#FF3B30',    // ネガティブ評価
    neutral: '#808080',     // ニュートラル
  },

  // グラデーション
  gradients: {
    primary: 'linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%)',
    card: 'linear-gradient(135deg, #1a1a1a 0%, #222222 100%)',
    button: 'linear-gradient(135deg, #007AFF 0%, #0056CC 100%)',
    success: 'linear-gradient(135deg, #34C759 0%, #28A745 100%)',
    error: 'linear-gradient(135deg, #FF3B30 0%, #DC3545 100%)',
  },

  // シャドウ
  shadows: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.5)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.6)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.7)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.8)',
  },
} as const;

/**
 * CSS変数用の色設定
 * Tailwind CSSで使用するためのHSL値
 */
export const CSS_VARIABLES = {
  // メインカラー
  '--background': '0 0% 4%',           // #0a0a0a
  '--foreground': '0 0% 100%',         // #ffffff
  
  // カード
  '--card': '0 0% 10%',                // #1a1a1a
  '--card-foreground': '0 0% 100%',    // #ffffff
  '--card-inner': '0 0% 6%',           // #0f0f0f - 内部カード用（より暗い）
  '--card-highlight': '0 0% 14%',      // #242424 - ハイライト用（より明るい）
  
  // ポップオーバー
  '--popover': '0 0% 16%',             // #2a2a2a
  '--popover-foreground': '0 0% 100%', // #ffffff
  
  // プライマリ
  '--primary': '0 0% 10%',             // #1a1a1a
  '--primary-foreground': '0 0% 100%', // #ffffff
  
  // セカンダリ
  '--secondary': '210 100% 50%',       // #007AFF
  '--secondary-foreground': '0 0% 100%', // #ffffff
  
  // ミュート
  '--muted': '0 0% 14%',               // #242424 - より明るい
  '--muted-foreground': '0 0% 50%',    // #808080
  
  // アクセント
  '--accent': '0 0% 16%',              // #2a2a2a
  '--accent-foreground': '0 0% 100%',  // #ffffff
  
  // 破壊的
  '--destructive': '0 84% 60%',        // #FF3B30
  '--destructive-foreground': '0 0% 100%', // #ffffff
  
  // ボーダー
  '--border': '0 0% 20%',              // #333333
  
  // 入力
  '--input': '0 0% 16%',               // #2a2a2a
  
  // リング
  '--ring': '210 100% 50%',            // #007AFF
  
  // チャート
  '--chart-1': '210 100% 50%',         // #007AFF
  '--chart-2': '142 76% 36%',          // #34C759
  '--chart-3': '30 100% 50%',          // #FF9500
  '--chart-4': '0 84% 60%',            // #FF3B30
  '--chart-5': '280 100% 60%',         // #AF52DE
  
  // 半径
  '--radius': '0.5rem',
} as const;

/**
 * 色の使用例とガイドライン
 */
export const COLOR_GUIDE = {
  // 背景色の使い分け
  backgrounds: {
    page: COLORS.background.main,      // ページ全体の背景
    card: COLORS.background.card,      // カードの背景
    modal: COLORS.background.modal,    // モーダルの背景
  },

  // テキスト色の使い分け
  text: {
    heading: COLORS.text.primary,      // 見出し
    body: COLORS.text.primary,         // 本文
    caption: COLORS.text.secondary,    // キャプション
    placeholder: COLORS.text.muted,    // プレースホルダー
  },

  // ボタンの色使い
  buttons: {
    primary: COLORS.secondary.main,    // プライマリボタン
    secondary: COLORS.background.card, // セカンダリボタン
    destructive: COLORS.status.error,  // 削除ボタン
    success: COLORS.status.success,    // 成功ボタン
  },

  // 状態表示
  states: {
    active: COLORS.secondary.main,     // アクティブ状態
    inactive: COLORS.text.muted,       // 非アクティブ状態
    loading: COLORS.text.secondary,    // ローディング状態
  },
} as const;

export type ColorScheme = typeof COLORS;

export type CSSVariables = typeof CSS_VARIABLES;
