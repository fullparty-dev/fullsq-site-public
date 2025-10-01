'use client';

import { AlertTriangle } from 'lucide-react';
import React, { createContext, useContext, useState, useCallback } from 'react';

import { Button } from './button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './dialog';

// 確認モーダルのコンテキスト
interface ConfirmModalContextType {
  showConfirm: (options: ConfirmOptions) => Promise<boolean>;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive';
  children?: React.ReactNode;
}

const ConfirmModalContext = createContext<ConfirmModalContextType | undefined>(undefined);

// 確認モーダルプロバイダー
export function ConfirmModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [resolve, setResolve] = useState<((value: boolean) => void) | null>(null);

  const showConfirm = useCallback((confirmOptions: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolvePromise) => {
      setOptions(confirmOptions);
      setResolve(() => resolvePromise);
      setIsOpen(true);
    });
  }, []);

  const handleConfirm = useCallback(() => {
    setIsOpen(false);
    if (resolve) {
      resolve(true);
    }
    setResolve(null);
  }, [resolve]);

  const handleCancel = useCallback(() => {
    setIsOpen(false);
    if (resolve) {
      resolve(false);
    }
    setResolve(null);
  }, [resolve]);

  return (
    <ConfirmModalContext.Provider value={{ showConfirm }}>
      {children}
      {options && (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                </div>
                <div>
                  <DialogTitle className="text-foreground">
                    {options.title}
                  </DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    {options.message}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            
            {options.children && (
              <div className="py-4">
                {options.children}
              </div>
            )}
            
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={handleCancel}
                className="text-foreground border-border hover:bg-muted"
              >
                {options.cancelText || 'キャンセル'}
              </Button>
              <Button
                variant={options.variant === 'destructive' ? 'destructive' : 'default'}
                onClick={handleConfirm}
                className={
                  options.variant === 'destructive'
                    ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                    : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                }
              >
                {options.confirmText || '確認'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </ConfirmModalContext.Provider>
  );
}

// 確認モーダルフック
export function useConfirmModal() {
  const context = useContext(ConfirmModalContext);
  if (!context) {
    throw new Error('useConfirmModal must be used within a ConfirmModalProvider');
  }
  return context;
}
