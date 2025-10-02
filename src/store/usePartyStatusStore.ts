import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import type { PartyStatusState } from '@/types/schema';

interface PartyStatusStore {
  // キャッシュされた参加状況
  cachedStatus: PartyStatusState | null;
  lastUpdated: number | null;
  isInitialized: boolean;
  
  // アクション
  setCachedStatus: (status: PartyStatusState) => void;
  clearCachedStatus: () => void;
  markAsInitialized: () => void;
  
  // ユーティリティ
  isParticipating: () => boolean;
  getCachedParty: () => PartyStatusState['party'];
  isCacheValid: (maxAge?: number) => boolean;
}

// キャッシュの有効期限（デフォルト5分）
const CACHE_MAX_AGE = 5 * 60 * 1000; // 5分

export const usePartyStatusStore = create<PartyStatusStore>()(
  persist(
    (set, get) => ({
      cachedStatus: null,
      lastUpdated: null,
      isInitialized: false,

      setCachedStatus: (status) => {
        set({
          cachedStatus: status,
          lastUpdated: Date.now()
        });
      },

      clearCachedStatus: () => {
        set({
          cachedStatus: null,
          lastUpdated: null
        });
      },

      markAsInitialized: () => {
        set({ isInitialized: true });
      },

      isParticipating: () => {
        const { cachedStatus } = get();
        return cachedStatus?.isParticipating ?? false;
      },

      getCachedParty: () => {
        const { cachedStatus } = get();
        return cachedStatus?.party ?? null;
      },

      isCacheValid: (maxAge = CACHE_MAX_AGE) => {
        const { lastUpdated } = get();
        if (!lastUpdated) return false;
        return (Date.now() - lastUpdated) < maxAge;
      }
    }),
    {
      name: 'party-status-cache',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        cachedStatus: state.cachedStatus,
        lastUpdated: state.lastUpdated,
        isInitialized: state.isInitialized
      })
    }
  )
);
