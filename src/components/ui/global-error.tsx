'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ErrorMessage } from './error-message';

export function GlobalError() {
  const { error, clearError } = useAuth();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (error) {
      setIsVisible(true);
      // 5秒後に自動的に非表示にする
      const timer = setTimeout(() => {
        setIsVisible(false);
        clearError();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [error, clearError]);

  if (!error || !isVisible) return null;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-md w-full mx-4">
      <ErrorMessage 
        error={error.message} 
        onDismiss={() => {
          setIsVisible(false);
          clearError();
        }}
      />
    </div>
  );
}
