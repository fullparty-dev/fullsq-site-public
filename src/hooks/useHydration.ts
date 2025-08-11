import { useState, useEffect } from 'react';
import { useGameStore } from '@/store/useGameStore';

export function useHydration() {
  const [hasHydrated, setHydrated] = useState(false);

  useEffect(() => {
    const checkHydration = () => {
      const isHydrated = (useGameStore as { persist?: { hasHydrated?: () => boolean } }).persist?.hasHydrated?.() ?? false;
      if (isHydrated) {
        setHydrated(true);
      }
    };

    // 即座にチェック
    checkHydration();

    // ハイドレーション完了を待つ
    const unsub = (useGameStore as { persist?: { onFinishHydration?: (callback: () => void) => () => void } }).persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });

    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  return hasHydrated;
}
