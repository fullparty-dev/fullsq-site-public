import { create } from 'zustand';

export interface MaintenanceInfo {
  id: string;
  isAnnouncement: boolean;
  isMaintenance: boolean;
  status: string; // "emergency", "scheduled", "active"
  startAt: string | null;
  endAt: string | null;
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

interface MaintenanceState {
  info: MaintenanceInfo | null;
  loading: boolean;
  error: string | null;
  
  // アクション
  setMaintenanceInfo: (info: MaintenanceInfo | null) => void;
  fetchMaintenanceInfo: () => Promise<void>;
  clearError: () => void;
}

export const useMaintenanceStore = create<MaintenanceState>((set) => ({
  info: null,
  loading: false,
  error: null,

  setMaintenanceInfo: (info: MaintenanceInfo | null) => {
    set({ info });
  },

  fetchMaintenanceInfo: async () => {
    set({ loading: true, error: null });

    try {
      const response = await fetch('/api/maintenance');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      set({
        info: data.success && data.data ? data.data : null,
        loading: false,
        error: null
      });

    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'メンテナンス情報の取得に失敗しました',
        loading: false
      });
    }
  },

  clearError: () => set({ error: null })
}));
