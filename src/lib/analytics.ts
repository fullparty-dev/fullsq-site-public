// Google Analytics 4 の設定とユーティリティ関数

import { getAuthToken } from './auth';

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

// DBにイベントを保存
const saveEventToDB = async (
  eventName: string,
  parameters?: Record<string, unknown>
) => {
  if (typeof window === 'undefined') return;

  try {
    // 認証トークンを取得（オプショナル）
    const token = await getAuthToken();
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    await fetch('/api/analytics/ui-events', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        eventName,
        eventData: parameters || {},
        location: window.location.pathname + window.location.search,
      }),
    });
  } catch (error) {
    // エラーは無視（イベント送信の失敗でアプリを壊さない）
    if (process.env.NODE_ENV === 'development') {
      // eslint-disable-next-line no-console
      console.warn('Failed to save event to DB:', error);
    }
  }
};

// カスタムイベントを追跡（GA4とDBの両方に送信）
export const trackEvent = async (
  eventName: string,
  parameters?: Record<string, unknown>
) => {
  // DBに保存（非同期、エラーは無視）
  saveEventToDB(eventName, parameters).catch(() => {
    // エラーは既にsaveEventToDB内で処理されている
  });

  // GA4にも送信（既存の動作を維持）
  if (!isGAEnabled()) {
    // デバッグ用: GA4が無効な場合のログ（開発環境のみ）
    if (process.env.NODE_ENV === 'development') {
      // eslint-disable-next-line no-console
      console.warn(`GA4 event not sent: ${eventName}`, {
        reason: !GA_MEASUREMENT_ID ? 'GA_MEASUREMENT_ID not set' : 'gtag not loaded',
        hasMeasurementId: !!GA_MEASUREMENT_ID,
        hasGtag: typeof window !== 'undefined' && typeof window.gtag !== 'undefined'
      });
    }
    return;
  }

  // デバッグ用: イベント送信時のログ（開発環境のみ）
  if (process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.log(`GA4 event sent: ${eventName}`, parameters);
  }

  window.gtag('event', eventName, {
    ...parameters,
    timestamp: new Date().toISOString(),
  });
};

// FullSQ専用のUI操作イベント追跡関数（DBに記録されないフロントエンドのユーザー行動のみ）
export const analytics = {
  // UI操作: フィルタ変更
  trackFilterChange: (filterType: string, filterValue: unknown) => {
    trackEvent('ui_filter_change', {
      filter_type: filterType,
      filter_value: typeof filterValue === 'string' ? filterValue : JSON.stringify(filterValue),
    });
  },

  // UI操作: モード切替
  trackModeChange: (gameTitle: string, modeId: string) => {
    trackEvent('ui_mode_change', {
      game_title: gameTitle,
      mode_id: modeId,
    });
  },

  // UI操作: ページ遷移
  trackPageTransition: (from: string, to: string) => {
    trackEvent('ui_page_transition', {
      from_page: from,
      to_page: to,
    });
  },

  // UI操作: タブ切替
  trackTabSwitch: (tabName: string) => {
    trackEvent('ui_tab_switch', {
      tab_name: tabName,
    });
  },

  // UI操作: ダイアログ開閉
  trackDialogOpen: (dialogType: string) => {
    trackEvent('ui_dialog_open', {
      dialog_type: dialogType,
    });
  },

  trackDialogClose: (dialogType: string) => {
    trackEvent('ui_dialog_close', {
      dialog_type: dialogType,
    });
  },

  // UI操作: エラー発生（UI操作中のエラー）
  trackUIError: (error: string, context?: string) => {
    trackEvent('ui_error', {
      error_message: error,
      context: context,
    });
  },

  // UI操作: 汎用的なボタンクリック（全てのボタンで使用）
  trackButtonClick: (buttonLabel: string, buttonVariant?: string, location?: string) => {
    trackEvent('ui_button_click', {
      button_label: buttonLabel,
      button_variant: buttonVariant || 'default',
      location: location || window.location.pathname,
    });
  },

  // UI操作: Select/Dropdown選択
  trackSelectChange: (selectLabel: string, selectedValue: string, location?: string) => {
    trackEvent('ui_select_change', {
      select_label: selectLabel,
      selected_value: selectedValue,
      location: location || (typeof window !== 'undefined' ? window.location.pathname : ''),
    });
  },

  // UI操作: Switch/Toggle変更
  trackSwitchChange: (switchLabel: string, isChecked: boolean, location?: string) => {
    trackEvent('ui_switch_change', {
      switch_label: switchLabel,
      is_checked: isChecked,
      location: location || (typeof window !== 'undefined' ? window.location.pathname : ''),
    });
  },

  // UI操作: リンク/ナビゲーションクリック
  trackLinkClick: (linkText: string, linkUrl: string, location?: string) => {
    trackEvent('ui_link_click', {
      link_text: linkText,
      link_url: linkUrl,
      location: location || (typeof window !== 'undefined' ? window.location.pathname : ''),
    });
  },

  // UI操作: スライダー操作
  trackSliderChange: (sliderLabel: string, value: unknown, location?: string) => {
    trackEvent('ui_slider_change', {
      slider_label: sliderLabel,
      value: typeof value === 'string' ? value : JSON.stringify(value),
      location: location || (typeof window !== 'undefined' ? window.location.pathname : ''),
    });
  },

  // UI操作: 通知クリック
  trackNotificationClick: (notificationType: string, notificationId: string) => {
    trackEvent('ui_notification_click', {
      notification_type: notificationType,
      notification_id: notificationId,
      location: typeof window !== 'undefined' ? window.location.pathname : '',
    });
  },

  // UI操作: 通知既読
  trackNotificationRead: (notificationId: string, isBulk?: boolean) => {
    trackEvent('ui_notification_read', {
      notification_id: notificationId,
      is_bulk: isBulk || false,
      location: typeof window !== 'undefined' ? window.location.pathname : '',
    });
  },

  // UI操作: カルーセルスワイプ（LP専用）
  trackCarouselSwipe: (direction: 'left' | 'right', stepIndex: number, totalSteps: number) => {
    trackEvent('ui_carousel_swipe', {
      direction: direction,
      step_index: stepIndex,
      total_steps: totalSteps,
      location: typeof window !== 'undefined' ? window.location.pathname : '',
    });
  },

  // UI操作: スクロール深度（LP専用）
  trackScrollDepth: (depth: 25 | 50 | 75 | 100) => {
    trackEvent('ui_scroll_depth', {
      depth: depth,
      location: typeof window !== 'undefined' ? window.location.pathname : '',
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
