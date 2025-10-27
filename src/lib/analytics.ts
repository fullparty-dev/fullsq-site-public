// Google Analytics 4 の設定とユーティリティ関数

declare global {
  interface Window {
    gtag: (
      command: 'config' | 'event' | 'js' | 'set',
      targetId: string | Record<string, unknown>,
      config?: Record<string, unknown>
    ) => void;
  }
}

// GA4測定ID（環境変数から取得）
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

// GA4が有効かどうかをチェック
export const isGAEnabled = () => {
  return typeof window !== 'undefined' && GA_MEASUREMENT_ID && window.gtag;
};

// ページビューを追跡
export const trackPageView = (url: string, title?: string) => {
  if (!isGAEnabled()) return;

  window.gtag('config', GA_MEASUREMENT_ID, {
    page_title: title || document.title,
    page_location: url,
  });
};

// カスタムイベントを追跡
export const trackEvent = (
  eventName: string,
  parameters?: Record<string, unknown>
) => {
  if (!isGAEnabled()) return;

  window.gtag('event', eventName, {
    ...parameters,
    timestamp: new Date().toISOString(),
  });
};

// FullSQ専用のイベント追跡関数
export const analytics = {
  // ユーザー登録
  trackUserRegistration: (userId: string, method: string = 'email') => {
    trackEvent('sign_up', {
      user_id: userId,
      method: method,
    });
  },

  // 初回ログイン
  trackFirstLogin: (userId: string) => {
    trackEvent('first_login', {
      user_id: userId,
    });
  },

  // パーティ作成
  trackPartyCreated: (userId: string, gameTitle: string, partyType: string) => {
    trackEvent('create_party', {
      user_id: userId,
      game_title: gameTitle,
      party_type: partyType,
    });
  },

  // パーティ参加
  trackPartyJoined: (userId: string, partyId: string, gameTitle: string) => {
    trackEvent('join_party', {
      user_id: userId,
      party_id: partyId,
      game_title: gameTitle,
    });
  },

  // パーティ完了（フルパ成立）
  trackPartyCompleted: (userId: string, partyId: string, gameTitle: string) => {
    trackEvent('party_completed', {
      user_id: userId,
      party_id: partyId,
      game_title: gameTitle,
    });
  },

  // 評価送信
  trackEvaluation: (userId: string, targetUserId: string, rating: 'good' | 'bad') => {
    trackEvent('user_evaluation', {
      user_id: userId,
      target_user_id: targetUserId,
      rating: rating,
    });
  },

  // プロフィール更新
  trackProfileUpdate: (userId: string, field: string) => {
    trackEvent('profile_update', {
      user_id: userId,
      field: field,
    });
  },

  // 検索実行
  trackSearch: (userId: string, gameTitle: string, filters: Record<string, unknown>) => {
    trackEvent('search', {
      user_id: userId,
      game_title: gameTitle,
      filters: JSON.stringify(filters),
    });
  },

  // エラー発生
  trackError: (userId: string, error: string, context?: string) => {
    trackEvent('error', {
      user_id: userId,
      error_message: error,
      context: context,
    });
  },
};

// ユーザープロパティを設定
export const setUserProperties = (userId: string, properties: Record<string, unknown>) => {
  if (!isGAEnabled()) return;

  window.gtag('set', {
    user_id: userId,
    ...properties,
  });
};

// コンバージョンイベント（重要度が高いアクション）
export const trackConversion = (eventName: string, value?: number, currency?: string) => {
  if (!isGAEnabled()) return;

  window.gtag('event', eventName, {
    value: value,
    currency: currency || 'JPY',
  });
};
