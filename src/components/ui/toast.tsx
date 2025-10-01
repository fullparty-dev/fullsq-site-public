'use client';

import { X, CheckCircle, AlertCircle } from 'lucide-react';
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

import { cn } from '@/lib/utils';

// トーストの種類
export type ToastType = 'success' | 'error';

// トーストのアイテム
export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  startTime?: number;
}

// トーストコンテキスト
interface ToastContextType {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// トーストプロバイダー
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast: ToastItem = {
      id,
      ...toast,
      // durationが指定されている場合のみstartTimeを設定
      ...(toast.duration !== undefined && toast.duration > 0 ? { startTime: Date.now() } : {}),
    };

    setToasts(prev => [...prev, newToast]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, clearToasts }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

// トーストフック
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  const { addToast } = context;

  return {
    success: (title: string, message?: string, duration?: number) => 
      addToast({ 
        type: 'success', 
        title, 
        ...(message ? { message } : {}), 
        duration: duration ?? 3000 
      }),
    error: (title: string, message?: string, duration?: number) => 
      addToast({ 
        type: 'error', 
        title, 
        ...(message ? { message } : {}), 
        ...(duration !== undefined ? { duration } : {})
      }), // durationがundefinedの場合は自動削除しない
  };
}

// トーストアイコン
function ToastIcon({ type }: { type: ToastType }) {
  const iconClasses = "h-5 w-5";
  
  switch (type) {
    case 'success':
      return <CheckCircle className={cn(iconClasses, "text-[hsl(var(--state-success))]")} />;
    case 'error':
      return <AlertCircle className={cn(iconClasses, "text-[hsl(var(--state-error))]")} />;
    default:
      return <AlertCircle className={cn(iconClasses, "text-[hsl(var(--state-error))]")} />;
  }
}

// トーストアイテム
function ToastItem({ toast, onRemove }: { toast: ToastItem; onRemove: (id: string) => void }) {
  const [progress, setProgress] = useState(100);
  const [isVisible, setIsVisible] = useState(true);

  // 自動削除の進行状況を管理
  useEffect(() => {
    if (!toast.duration || toast.duration <= 0 || !toast.startTime) return;

    const updateProgress = () => {
      const now = Date.now();
      const elapsed = now - (toast.startTime!);
      const acceleratedDuration = Math.max(100, (toast.duration!) - 100); // 最低100msは確保
      const remaining = Math.max(0, acceleratedDuration - elapsed);
      const newProgress = (remaining / acceleratedDuration) * 100;
      
      setProgress(newProgress);
      
      if (elapsed >= (toast.duration!)) { // 実際の時間で削除
        setIsVisible(false);
        onRemove(toast.id);
        return;
      }
      
      requestAnimationFrame(updateProgress);
    };
    
    // 即座に開始
    requestAnimationFrame(updateProgress);
  }, [toast.duration, toast.startTime, toast.id, onRemove]);

  const bgColor = {
    success: 'bg-[hsl(var(--state-success-bg))] border-[hsl(var(--state-success-border))]',
    error: 'bg-[hsl(var(--state-error-bg))] border-[hsl(var(--state-error-border))]',
  }[toast.type];

      const textColor = {
      success: 'text-[hsl(var(--state-success))]',
      error: 'text-[hsl(var(--state-error))]',
    }[toast.type];

      const progressColor = {
      success: 'text-[hsl(var(--state-success))]',
      error: 'text-[hsl(var(--state-error))]',
    }[toast.type];

  if (!isVisible) return null;

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-4 rounded-lg border border-border shadow-lg max-w-sm w-full relative',
        'transform transition-all duration-300 ease-in-out',
        'animate-in slide-in-from-right-full',
        bgColor
      )}
    >
      <ToastIcon type={toast.type} />
      
      <div className="flex-1 min-w-0">
        <h4 className={cn('font-medium text-sm', textColor)}>
          {toast.title}
        </h4>
        {toast.message && (
          <p className={cn('text-sm mt-1 opacity-90 text-muted-foreground')}>
            {toast.message}
          </p>
        )}
      </div>
      
      {/* 削除ボタンと円形進行バー */}
      <div className="flex-shrink-0 relative">
        {toast.duration !== undefined && toast.duration > 0 && (
          <div className="absolute inset-0 w-6 h-6">
            <svg className="w-6 h-6 transform -rotate-90" viewBox="0 0 24 24">
              {/* 背景円（薄い色） */}
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
                strokeOpacity="0.2"
                className={progressColor}
              />
              {/* 進行バー円 */}
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 10}`}
                strokeDashoffset={`${2 * Math.PI * 10 * (1 - Math.max(0, progress) / 100)}`}
                strokeLinecap="round"
                className={cn('transition-all duration-100', progressColor)}
              />
            </svg>
          </div>
        )}
        <button
          onClick={() => onRemove(toast.id)}
          className={cn(
            'relative p-1 rounded-md hover:bg-muted transition-colors',
            textColor
          )}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// トーストコンテナ
function ToastContainer() {
  const context = useContext(ToastContext);
  if (!context) return null;

  const { toasts, removeToast } = context;

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map(toast => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onRemove={removeToast}
        />
      ))}
    </div>
  );
}
