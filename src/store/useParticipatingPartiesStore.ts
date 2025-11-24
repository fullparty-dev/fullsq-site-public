import { create } from 'zustand';
import { getParticipatingParties, type PartyWithDetails } from '@/lib/api/parties';

interface ParticipatingPartiesState {
  parties: PartyWithDetails[];
  loading: boolean;
  error: string | null;
  isFetching: boolean;
  hasInitialized: boolean;
  fetchParties: () => Promise<void>;
}

/**
 * 参加中パーティのグローバルストア
 * 複数のコンポーネントで状態を共有
 */
export const useParticipatingPartiesStore = create<ParticipatingPartiesState>((set, get) => ({
  parties: [],
  loading: false,
  error: null,
  isFetching: false,
  hasInitialized: false,

  fetchParties: async () => {
    const state = get();
    
    // 既にフェッチ中なら何もしない
    if (state.isFetching) {
      return;
    }

    set({ loading: true, error: null, isFetching: true });

    try {
      const result = await getParticipatingParties();

      if (!result.success) {
        throw new Error('パーティの取得に失敗しました');
      }

      const newParties = result.parties || [];
      
      set({ 
        parties: newParties, 
        loading: false, 
        error: null,
        isFetching: false,
        hasInitialized: true
      });
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'パーティの取得に失敗しました';
      set({ error: errorMessage, parties: [], loading: false, isFetching: false, hasInitialized: true });
    }
  }
}));

