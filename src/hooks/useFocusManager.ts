import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from './useAuth';
import { useFocusStore } from '@/store/focusStore';

interface UseFocusManagerOptions {
  onFocus?: () => void | Promise<void>;
  enabled?: boolean;
}

export const useFocusManager = (options: UseFocusManagerOptions = {}) => {
  const { onFocus, enabled = true } = options;
  const { isAuthenticated, isInitialized, isLoggingOut } = useAuth();
  const { isEnabled: globalFocusEnabled } = useFocusStore();
  const isProcessingRef = useRef(false);
  const focusHandlerRef = useRef<(() => void) | null>(null);

  const handleFocus = useCallback(async () => {
    // 認証が初期化されていない、または未認証の場合は何もしない
    if (!isInitialized || !isAuthenticated) {
      console.log('🔒 フォーカスイベント: 認証未完了のためスキップ');
      return;
    }

    // ログアウト処理中の場合はスキップ
    if (isLoggingOut) {
      console.log('🚪 フォーカスイベント: ログアウト処理中のためスキップ');
      return;
    }

    // 既に処理中の場合はスキップ
    if (isProcessingRef.current) {
      console.log('⏳ フォーカスイベント: 既に処理中のためスキップ');
      return;
    }

    // ローカルまたはグローバルで無効化されている場合はスキップ
    if (!enabled || !globalFocusEnabled) {
      console.log('🚫 フォーカスイベント: 無効化されているためスキップ', { enabled, globalFocusEnabled });
      return;
    }

    try {
      isProcessingRef.current = true;
      console.log('📱 フォーカスイベント処理開始');
      
      if (onFocus) {
        await onFocus();
      }
      
      console.log('✅ フォーカスイベント処理完了');
    } catch (error) {
      console.error('❌ フォーカスイベント処理エラー:', error);
    } finally {
      isProcessingRef.current = false;
    }
  }, [onFocus, enabled, globalFocusEnabled, isAuthenticated, isInitialized, isLoggingOut]);

  useEffect(() => {
    if (!enabled || !globalFocusEnabled || isLoggingOut) {
      console.log('🚫 フォーカスイベントリスナー: 無効化', { enabled, globalFocusEnabled, isLoggingOut });
      return;
    }

    // ハンドラーをrefに保存
    focusHandlerRef.current = handleFocus;

    // イベントリスナーを追加
    window.addEventListener('focus', handleFocus);
    console.log('📱 フォーカスイベントリスナー追加');

    // クリーンアップ
    return () => {
      console.log('🧹 フォーカスイベントリスナー削除');
      window.removeEventListener('focus', handleFocus);
      focusHandlerRef.current = null;
      isProcessingRef.current = false;
    };
      }, [handleFocus, enabled, globalFocusEnabled, isLoggingOut]);

  // 手動でフォーカスイベントをトリガーする関数
  const triggerFocus = useCallback(() => {
    if (focusHandlerRef.current) {
      focusHandlerRef.current();
    }
  }, []);

  // 処理中かどうかを確認する関数
  const isProcessing = useCallback(() => {
    return isProcessingRef.current;
  }, []);

  return {
    triggerFocus,
    isProcessing,
  };
};
