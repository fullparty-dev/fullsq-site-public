'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

// トーストの種類
export type ToastType = 'success' | 'error' | 'info' | 'warning';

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
      duration: 3000, // デフォルト3秒
      startTime: Date.now(), // 開始時刻を記録
      ...toast,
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
      addToast({ type: 'success', title, message, duration: duration ?? 3000 }),
    error: (title: string, message?: string, duration?: number) => 
      addToast({ type: 'error', title, message, duration: duration ?? 0 }), // エラーは自動削除しない
    info: (title: string, message?: string, duration?: number) => 
      addToast({ type: 'info', title, message, duration: duration ?? 3000 }),
    warning: (title: string, message?: string, duration?: number) => 
      addToast({ type: 'warning', title, message, duration: duration ?? 3000 }),
  };
}

// トーストアイコン
function ToastIcon({ type }: { type: ToastType }) {
  const iconClasses = "h-5 w-5";
  
  switch (type) {
    case 'success':
      return <CheckCircle className={cn(iconClasses, "text-[hsl(var(--state-success))]")} />;
    case 'error':
      return <AlertCircle className={cn(iconClasses, "text-destructive")} />;
    case 'warning':
      return <AlertTriangle className={cn(iconClasses, "text-[hsl(var(--state-warning))]")} />;
    case 'info':
      return <Info className={cn(iconClasses, "text-secondary")} />;
    default:
      return <Info className={cn(iconClasses, "text-secondary")} />;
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
      const acceleratedDuration = (toast.duration!) - 100; // 100ms短い時間で進行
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
    error: 'bg-destructive/10 border-destructive/20',
    warning: 'bg-[hsl(var(--state-warning-bg))] border-[hsl(var(--state-warning-border))]',
    info: 'bg-secondary/10 border-secondary/20',
  }[toast.type];

      const textColor = {
      success: 'text-[hsl(var(--state-success))]',
      error: 'text-destructive',
      warning: 'text-[hsl(var(--state-warning))]',
      info: 'text-secondary',
    }[toast.type];

      const progressColor = {
      success: 'text-[hsl(var(--state-success))]',
      error: 'text-destructive',
      warning: 'text-[hsl(var(--state-warning))]',
      info: 'text-secondary',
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
        {toast.duration && toast.duration > 0 && toast.type !== 'error' && (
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
    <div className="fixed top-4 right-4 z-50 space-y-2 bg-background/80 backdrop-blur-sm rounded-lg p-2">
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
