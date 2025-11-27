'use client'

import { useEffect } from 'react'

// colors.tsは削除され、globals.cssで一元管理
import type { PartyEvaluationModalProps } from '@/types/schema'

export default function PartyEvaluationModal({ 
  onClose, 
  partyId: _partyId,
  party: _party,
  onEvaluationComplete
}: PartyEvaluationModalProps) {
  // 評価機能は一時的に無効化されています
  // 有効化する場合は、この早期リターンを削除してください
  useEffect(() => {
    // 評価モーダルを即座に閉じる
    if (onEvaluationComplete) {
      void onEvaluationComplete();
    } else {
      onClose();
    }
  }, [onClose, onEvaluationComplete]);
  
  return null;
  
  // 評価機能が無効化されています
  // 有効化する場合は、git の履歴からコードを復元してください
}
