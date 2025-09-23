'use client';

import { useState, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import { useToast } from '@/components/ui/toast';
import type { Party } from '@/types/schema';

interface UsePartyLeaveOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  onRequiresEvaluation?: (party: Party, partyMembers: unknown[]) => void;
  onStateSync?: () => void;
}

export function usePartyLeave(options: UsePartyLeaveOptions = {}) {
  const { user } = useAuth();
  const toast = useToast();
  const [isLeaving, setIsLeaving] = useState(false);
  
  // optionsをrefで管理して依存配列の問題を回避
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const leaveParty = useCallback(async (party: Party, skipConfirmation = false) => {
    if (!user?.id) {
      toast.error('ログインが必要です');
      return;
    }

    console.log('統一退出処理開始 - partyId:', party.id, 'skipConfirmation:', skipConfirmation);
    setIsLeaving(true);

    try {
      const response = await fetch(`/api/party/${party.id}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      const data = await response.json();
      console.log('統一退出APIレスポンス:', data);

      if (!response.ok) {
        throw new Error(data.error || 'パーティからの退出に失敗しました');
      }

      // 評価が必要な場合
      if (data.requiresEvaluation && data.partyMembers) {
        console.log('評価が必要です - 評価モーダルを表示');
        optionsRef.current.onRequiresEvaluation?.(party, data.partyMembers);
        // 評価完了後に退出処理が実行されるため、ここでは早期リターン
        return;
      }

      // 成功時の処理
      toast.success('パーティから退出しました');
      optionsRef.current.onSuccess?.();

    } catch (error) {
      console.error('統一退出処理エラー:', error);
      const errorMessage = error instanceof Error ? error.message : '退出に失敗しました';
      toast.error(errorMessage);
      
      // 状態の不整合を防ぐため、状態同期を実行
      optionsRef.current.onStateSync?.();
      
      optionsRef.current.onError?.(error instanceof Error ? error : new Error(errorMessage));
    } finally {
      setIsLeaving(false);
    }
  }, [user?.id, toast]); // optionsを依存配列から削除して無限再作成を防ぐ

  return {
    leaveParty,
    isLeaving
  };
}
