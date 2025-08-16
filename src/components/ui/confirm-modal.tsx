'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// 確認モーダルの種類
export type ConfirmModalType = 'warning' | 'error' | 'info' | 'success';

// 確認モーダルのオプション
export interface ConfirmModalOptions {
  title: string;
  message: string;
  type?: ConfirmModalType;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  cancelVariant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
}

// 確認モーダルの状態
interface ConfirmModalState extends ConfirmModalOptions {
  isOpen: boolean;
  resolve: (value: boolean) => void;
}

// 確認モーダルコンテキスト
interface ConfirmModalContextType {
  showConfirmModal: (options: ConfirmModalOptions) => Promise<boolean>;
}

const ConfirmModalContext = createContext<ConfirmModalContextType | undefined>(undefined);

// 確認モーダルプロバイダー
export function ConfirmModalProvider({ children }: { children: React.ReactNode }) {
  const [modalState, setModalState] = useState<ConfirmModalState | null>(null);

  const showConfirmModal = useCallback((options: ConfirmModalOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setModalState({
        ...options,
        isOpen: true,
        resolve,
      });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    if (modalState) {
      modalState.resolve(true);
      setModalState(null);
    }
  }, [modalState]);

  const handleCancel = useCallback(() => {
    if (modalState) {
      modalState.resolve(false);
      setModalState(null);
    }
  }, [modalState]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleConfirm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  }, [handleConfirm, handleCancel]);

  return (
    <ConfirmModalContext.Provider value={{ showConfirmModal }}>
      {children}
      
      {modalState && (
        <Dialog open={modalState.isOpen} onOpenChange={() => handleCancel()}>
          <DialogContent 
            className="max-w-md p-6"
            onKeyDown={handleKeyDown}
          >
            <div className="flex items-start gap-3">
              <ConfirmModalIcon type={modalState.type || 'info'} />
              
              <div className="flex-1">
                <DialogTitle className="text-lg font-semibold">
                  {modalState.title}
                </DialogTitle>
                
                <DialogDescription className="mt-2 text-gray-600">
                  {modalState.message}
                </DialogDescription>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6 justify-end">
              <Button
                variant={modalState.cancelVariant || 'outline'}
                onClick={handleCancel}
                className="min-w-[80px]"
              >
                {modalState.cancelText || 'キャンセル'}
              </Button>
              
              <Button
                variant={modalState.confirmVariant || 'default'}
                onClick={handleConfirm}
                className="min-w-[80px]"
              >
                {modalState.confirmText || '確認'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </ConfirmModalContext.Provider>
  );
}

// 確認モーダルアイコン
function ConfirmModalIcon({ type }: { type: ConfirmModalType }) {
  const iconClasses = "h-6 w-6 flex-shrink-0 mt-0.5";
  
  switch (type) {
    case 'warning':
      return <AlertTriangle className={cn(iconClasses, "text-yellow-500")} />;
    case 'error':
      return <AlertCircle className={cn(iconClasses, "text-red-500")} />;
    case 'success':
      return <CheckCircle className={cn(iconClasses, "text-green-500")} />;
    case 'info':
    default:
      return <Info className={cn(iconClasses, "text-blue-500")} />;
  }
}

// 確認モーダルフック
export function useConfirmModal() {
  const context = useContext(ConfirmModalContext);
  if (!context) {
    throw new Error('useConfirmModal must be used within a ConfirmModalProvider');
  }

  const { showConfirmModal } = context;

  return {
    showConfirmModal,
    // 便利なメソッド
    confirm: (title: string, message: string) => 
      showConfirmModal({ title, message, type: 'info' }),
    confirmWarning: (title: string, message: string) => 
      showConfirmModal({ title, message, type: 'warning' }),
    confirmDestructive: (title: string, message: string) => 
      showConfirmModal({ 
        title, 
        message, 
        type: 'error',
        confirmVariant: 'destructive',
        confirmText: '削除',
        cancelText: 'キャンセル'
      }),
  };
}
